import React, { useState, useEffect } from 'react';
import {
  Download,
  CheckCircle2,
  Loader2,
  Smartphone,
  ExternalLink,
  FolderOpen,
  X,
  Apple,
  PackageCheck,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { DeviceInfo } from '../utils/pwa-utils';
import { Language, Theme } from '../utils/translations';

export type PackageTarget = 'android' | 'ios';

interface AppPackageDownloadButtonProps {
  deviceInfo: DeviceInfo;
  isInstallable: boolean;
  isInstalled: boolean;
  language?: Language;
  theme?: Theme;
  onInstall?: () => Promise<'accepted' | 'dismissed' | 'unsupported'>;
  onOpenInstallModal?: () => void;
  onOpenApp?: () => void;
  variant?: 'hero' | 'card';
}

const PACKAGES: Record<
  PackageTarget,
  { filename: string; url: string; labelAr: string; labelEn: string; sizeText: string }
> = {
  android: {
    filename: 'Mammies-Kids-Safe-v1.0.apk',
    url: '/Mammies-Kids-Safe-v1.0.apk',
    labelAr: 'حزمة أندرويد (APK)',
    labelEn: 'Android Package (APK)',
    sizeText: '5.4 KB',
  },
  ios: {
    filename: 'Mammies-Kids-Safe-v1.0.ipa',
    url: '/Mammies-Kids-Safe-v1.0.ipa',
    labelAr: 'حزمة آيفون (IPA)',
    labelEn: 'iOS Package (IPA)',
    sizeText: '4.7 KB',
  },
};

export const AppPackageDownloadButton: React.FC<AppPackageDownloadButtonProps> = ({
  deviceInfo,
  isInstallable,
  isInstalled,
  language = 'ar',
  onInstall,
  onOpenInstallModal,
  onOpenApp,
  variant = 'hero',
}) => {
  const isAr = language === 'ar';

  const [selectedTarget, setSelectedTarget] = useState<PackageTarget>(
    deviceInfo.platform === 'ios' ? 'ios' : 'android'
  );
  const [downloadState, setDownloadState] = useState<'idle' | 'downloading' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [showPostDownloadPrompt, setShowPostDownloadPrompt] = useState(false);
  const [downloadedUrl, setDownloadedUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [installFeedback, setInstallFeedback] = useState('');

  useEffect(() => {
    setSelectedTarget(deviceInfo.platform === 'ios' ? 'ios' : 'android');
  }, [deviceInfo.platform]);

  useEffect(() => {
    return () => {
      if (downloadedUrl) {
        URL.revokeObjectURL(downloadedUrl);
      }
    };
  }, [downloadedUrl]);

  const activePkg = PACKAGES[selectedTarget];

  const triggerDownload = async () => {
    if (downloadState === 'downloading') return;

    setDownloadState('downloading');
    setProgress(8);
    setErrorMessage('');
    setInstallFeedback('');

    try {
      const response = await fetch(activePkg.url, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const contentLengthHeader = response.headers.get('content-length');
      const totalBytes = contentLengthHeader ? parseInt(contentLengthHeader, 10) : 0;

      let blob: Blob;
      if (response.body && typeof response.body.getReader === 'function') {
        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let receivedBytes = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            receivedBytes += value.length;
            if (totalBytes > 0) {
              const pct = Math.min(95, Math.round((receivedBytes / totalBytes) * 100));
              setProgress(Math.max(15, pct));
            } else {
              setProgress((prev) => Math.min(92, prev + 20));
            }
          }
        }
        blob = new Blob(chunks as BlobPart[], {
          type:
            selectedTarget === 'android'
              ? 'application/vnd.android.package-archive'
              : 'application/octet-stream',
        });
      } else {
        setProgress(65);
        blob = await response.blob();
      }

      setProgress(100);

      if (downloadedUrl) {
        URL.revokeObjectURL(downloadedUrl);
      }
      const objectUrl = URL.createObjectURL(blob);
      setDownloadedUrl(objectUrl);

      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = activePkg.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloadState('completed');
      setShowPostDownloadPrompt(true);

      try {
        confetti({
          particleCount: 55,
          spread: 60,
          origin: { y: 0.65 },
        });
      } catch {}
    } catch {
      setDownloadState('error');
      setErrorMessage(
        isAr
          ? 'تعذر تحميل الحزمة، يرجى المحاولة مرة أخرى أو استخدام التثبيت الفوري.'
          : 'Package download failed. Please retry or use instant PWA install.'
      );
    }
  };

  const handleInstallPromptAction = async () => {
    if (isInstallable && onInstall) {
      const outcome = await onInstall();
      if (outcome === 'accepted') {
        setInstallFeedback(
          isAr ? 'تم تثبيت التطبيق على جهازك بنجاح!' : 'App installed on your device!'
        );
        return;
      }
    }
    if (onOpenInstallModal) {
      setShowPostDownloadPrompt(false);
      onOpenInstallModal();
    } else {
      setInstallFeedback(
        selectedTarget === 'android'
          ? isAr
            ? 'افتحي الملف المحمّل من إشعارات المتصفح أو اضغطي ⋮ ثم "تثبيت التطبيق".'
            : 'Open the downloaded file from browser downloads or tap browser menu -> Install app.'
          : isAr
          ? 'في آيفون: اضغطي زر المشاركة بمتصفح Safari ثم "إضافة إلى الشاشة الرئيسية".'
          : 'On iPhone: Tap Share in Safari -> Add to Home Screen.'
      );
    }
  };

  const handleOpenPackageFile = () => {
    if (downloadedUrl) {
      const link = document.createElement('a');
      link.href = downloadedUrl;
      link.download = activePkg.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    setInstallFeedback(
      isAr
        ? `تم تجهيز الملف (${activePkg.filename}) في مجلد التنزيلات بجهازك.`
        : `File (${activePkg.filename}) is ready in your Downloads folder.`
    );
  };

  const handleOpenAppNow = () => {
    setShowPostDownloadPrompt(false);
    if (onOpenApp) {
      onOpenApp();
    } else {
      const el = document.getElementById('mammies-app');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full space-y-3" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Platform Package Segmented Selector */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-stone-600 dark:text-stone-400">
          {isAr ? 'تحميل حزمة التثبيت المباشرة:' : 'Direct package download:'}
        </span>
        <div className="inline-flex p-1 rounded-xl bg-[#F3EFE8] dark:bg-[#24211F] border border-stone-200 dark:border-[#2E2A27]">
          <button
            type="button"
            onClick={() => {
              setSelectedTarget('android');
              setDownloadState('idle');
            }}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              selectedTarget === 'android'
                ? 'bg-white dark:bg-[#1B1917] text-stone-900 dark:text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{isAr ? 'أندرويد (.APK)' : 'Android (.APK)'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedTarget('ios');
              setDownloadState('idle');
            }}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              selectedTarget === 'ios'
                ? 'bg-white dark:bg-[#1B1917] text-stone-900 dark:text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <Apple className="w-3.5 h-3.5 text-stone-700 dark:text-stone-300" />
            <span>{isAr ? 'آيفون (.IPA)' : 'iOS (.IPA)'}</span>
          </button>
        </div>
      </div>

      {/* Download Action Button */}
      <button
        type="button"
        onClick={triggerDownload}
        disabled={downloadState === 'downloading'}
        className={`w-full min-h-[48px] transition flex items-center justify-center gap-2.5 cursor-pointer font-bold rounded-xl ${
          variant === 'hero'
            ? 'py-3 px-5 bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-stone-200 text-white dark:text-stone-900 text-xs sm:text-sm'
            : 'py-3.5 px-5 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm'
        } disabled:opacity-75`}
      >
        {downloadState === 'downloading' ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span className="tabular-nums">
              {isAr
                ? `جاري تحميل ${activePkg.filename}... (${progress}%)`
                : `Downloading ${activePkg.filename}... (${progress}%)`}
            </span>
          </>
        ) : downloadState === 'completed' ? (
          <>
            <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
            <span>
              {isAr
                ? `تم التحميل (${activePkg.filename}) · اضغط لفتح/تثبيت`
                : `Downloaded (${activePkg.filename}) · Open / Install`}
            </span>
          </>
        ) : (
          <>
            <Download className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              {isAr
                ? `تحميل حزمة التطبيق (${activePkg.labelAr} · ${activePkg.sizeText})`
                : `Download App Package (${activePkg.labelEn} · ${activePkg.sizeText})`}
            </span>
          </>
        )}
      </button>

      {/* Live Progress Bar while downloading */}
      {downloadState === 'downloading' && (
        <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-[#24211F] overflow-hidden">
          <div
            className="h-full bg-[#1D4ED8] dark:bg-[#2563EB] transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Error feedback */}
      {downloadState === 'error' && errorMessage && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Re-open prompt button when completed & closed */}
      {downloadState === 'completed' && !showPostDownloadPrompt && (
        <button
          type="button"
          onClick={() => setShowPostDownloadPrompt(true)}
          className="w-full min-h-[40px] py-2 px-4 rounded-xl bg-teal-50 dark:bg-teal-950/30 hover:bg-teal-100 dark:hover:bg-teal-950/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/50 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <PackageCheck className="w-4 h-4" />
          <span>
            {isAr
              ? 'عرض خيارات فتح أو تثبيت الحزمة المحمّلة'
              : 'Show Open or Install Prompt'}
          </span>
        </button>
      )}

      {/* POST-DOWNLOAD PROMPT MODAL */}
      {showPostDownloadPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-download-title"
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-stone-200 dark:border-[#2E2A27] bg-white dark:bg-[#1B1917] text-stone-900 dark:text-stone-100 shadow-2xl overflow-hidden p-6 space-y-5">
            <button
              type="button"
              onClick={() => setShowPostDownloadPrompt(false)}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="absolute top-4 left-4 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-stone-500 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-[#24211F] transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2.5 pt-1">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/50 text-teal-700 dark:text-teal-400 flex items-center justify-center">
                <PackageCheck className="w-7 h-7" />
              </div>

              <h3 id="post-download-title" className="text-xl font-black">
                {isAr ? 'اكتمل تحميل الحزمة بنجاح' : 'Package Download Complete'}
              </h3>

              <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                {isAr ? (
                  <>
                    تم تنزيل الحزمة{' '}
                    <code className="px-1.5 py-0.5 rounded bg-stone-100 dark:bg-[#24211F] text-[#1D4ED8] dark:text-[#60A5FA] font-mono" dir="ltr">
                      {activePkg.filename}
                    </code>{' '}
                    على جهازك. هل ترغبين في <strong>تثبيت التطبيق</strong> أو <strong>فتحه</strong> الآن؟
                  </>
                ) : (
                  <>
                    Package <code className="font-mono">{activePkg.filename}</code> has finished downloading. Would you like to <strong>Open</strong> or <strong>Install</strong> it now?
                  </>
                )}
              </p>
            </div>

            {installFeedback && (
              <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/50 text-teal-800 dark:text-teal-300 text-xs font-semibold text-center">
                {installFeedback}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleInstallPromptAction}
                className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>
                  {isInstalled
                    ? isAr
                      ? 'التطبيق مثبت · تثبيت / تحديث الآن'
                      : 'Installed · Re-install / Update'
                    : isAr
                    ? 'تثبيت التطبيق على الشاشة الرئيسية'
                    : 'Install App on Home Screen'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleOpenAppNow}
                className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{isAr ? 'فتح التطبيق واستخدامه الآن' : 'Open App Now'}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenPackageFile}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#F3EFE8] dark:bg-[#24211F] hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-[#2E2A27] text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <FolderOpen className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                <span>
                  {isAr
                    ? `إعادة حفظ الحزمة (${activePkg.filename})`
                    : `Save Package Again (${activePkg.filename})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
