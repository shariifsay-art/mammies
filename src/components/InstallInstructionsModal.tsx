import React, { useState } from 'react';
import { X, Smartphone, Apple, Download, CheckCircle2 } from 'lucide-react';
import { Language, Theme } from '../utils/translations';
import { DeviceInfo } from '../utils/pwa-utils';

interface InstallInstructionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  deviceInfo: DeviceInfo;
  isInstallable: boolean;
  onInstall?: () => Promise<'accepted' | 'dismissed' | 'unsupported'>;
  language?: Language;
  theme?: Theme;
}

export const InstallInstructionsModal: React.FC<InstallInstructionsModalProps> = ({
  isOpen,
  onClose,
  deviceInfo,
  isInstallable,
  onInstall,
  language = 'ar',
}) => {
  if (!isOpen) return null;
  const isAr = language === 'ar';
  const [platformTab, setPlatformTab] = useState<'android' | 'ios'>(
    deviceInfo.platform === 'ios' ? 'ios' : 'android'
  );

  const handleInstallClick = async () => {
    if (isInstallable && onInstall) {
      try {
        const res = await onInstall();
        if (res === 'accepted') {
          onClose();
          return;
        }
      } catch {}
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1B1917] max-w-lg w-full rounded-3xl border border-stone-200 dark:border-[#2E2A27] p-6 sm:p-8 shadow-2xl space-y-6 text-right" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-[#2E2A27] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-blue-500/10 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center font-bold">
              <Download className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-black text-stone-900 dark:text-stone-50">
              {isAr ? 'خطوات تثبيت تطبيق ماميز على الشاشة الرئيسية' : 'Install Mammies on Home Screen'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-[#24211F] text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex p-1 rounded-2xl bg-[#F3EFE8] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
          <button
            type="button"
            onClick={() => setPlatformTab('android')}
            className={`flex-1 min-h-[42px] rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              platformTab === 'android'
                ? 'bg-[#1D4ED8] text-white shadow-sm'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>{isAr ? 'هواتف أندرويد (Chrome)' : 'Android'}</span>
          </button>
          <button
            type="button"
            onClick={() => setPlatformTab('ios')}
            className={`flex-1 min-h-[42px] rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              platformTab === 'ios'
                ? 'bg-[#1D4ED8] text-white shadow-sm'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            <Apple className="w-4 h-4" />
            <span>{isAr ? 'هواتف آيفون (Safari)' : 'iPhone iOS'}</span>
          </button>
        </div>

        <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
          {platformTab === 'android' ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/40 text-xs text-teal-800 dark:text-teal-300 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>طريقة مضمونة وثابتة لظهور أيقونة التطبيق بشكل دائم على أندرويد</span>
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
                  <span className="w-6 h-6 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] font-mono font-bold flex items-center justify-center shrink-0">1</span>
                  <div>
                    <strong className="block font-black text-stone-900 dark:text-stone-100">افتح متصفح Google Chrome</strong>
                    <p className="text-stone-500 dark:text-stone-400 text-xs mt-0.5">تأكد من فتح رابط التطبيق داخل متصفح كروم الأساسي على هاتفك.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
                  <span className="w-6 h-6 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] font-mono font-bold flex items-center justify-center shrink-0">2</span>
                  <div>
                    <strong className="block font-black text-stone-900 dark:text-stone-100">اضغط على زر القائمة (⋮) الثلاث نقاط</strong>
                    <p className="text-stone-500 dark:text-stone-400 text-xs mt-0.5">ستجدها في أعلى الزاوية اليمنى أو اليسرى لمتصفح كروم.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
                  <span className="w-6 h-6 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] font-mono font-bold flex items-center justify-center shrink-0">3</span>
                  <div>
                    <strong className="block font-black text-stone-900 dark:text-stone-100">اختر «الإضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق»</strong>
                    <p className="text-stone-500 dark:text-stone-400 text-xs mt-0.5">انقر عليها ثم أكد التثبيت بالضغط على «إضافة» أو «تثبيت» (Install).</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
                  <span className="w-6 h-6 rounded-full bg-teal-600/10 text-teal-700 dark:text-teal-400 font-mono font-bold flex items-center justify-center shrink-0">4</span>
                  <div>
                    <strong className="block font-black text-stone-900 dark:text-stone-100">مبروك! الأيقونة أصبحت على شاشتك الرئيسية</strong>
                    <p className="text-stone-500 dark:text-stone-400 text-xs mt-0.5">يفتح التطبيق في شاشة كاملة مستقلة وبدون شريط متصفح وبكفاءة تامة.</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/40 text-xs text-teal-800 dark:text-teal-300 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>خطوات التثبيت على هواتف آيفون (iOS Safari)</span>
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
                  <span className="w-6 h-6 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] font-mono font-bold flex items-center justify-center shrink-0">1</span>
                  <div>
                    <strong className="block font-black text-stone-900 dark:text-stone-100">افتح الرابط في متصفح Safari</strong>
                    <p className="text-stone-500 dark:text-stone-400 text-xs mt-0.5">تأكد من استخدام متصفح سفاري الافتراضي على أجهزة آيفون.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
                  <span className="w-6 h-6 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] font-mono font-bold flex items-center justify-center shrink-0">2</span>
                  <div>
                    <strong className="block font-black text-stone-900 dark:text-stone-100">اضغط على زر المشاركة (Share)</strong>
                    <p className="text-stone-500 dark:text-stone-400 text-xs mt-0.5">ستجد الأيقونة أسفل الشاشة (مربع يخرج منه سهم للأعلى).</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
                  <span className="w-6 h-6 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] font-mono font-bold flex items-center justify-center shrink-0">3</span>
                  <div>
                    <strong className="block font-black text-stone-900 dark:text-stone-100">اختر «إضافة إلى الشاشة الرئيسية»</strong>
                    <p className="text-stone-500 dark:text-stone-400 text-xs mt-0.5">مرر للأسفل في خيارات القائمة وانقر عليها ثم اضغط «إضافة» (Add).</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-stone-200 dark:border-[#2E2A27] flex flex-col sm:flex-row gap-2.5">
          {isInstallable && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex-1 py-3 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>{isAr ? 'تثبيت التطبيق الآن بنقرة واحدة' : 'Install App Now'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="py-3 px-5 rounded-xl bg-stone-100 dark:bg-[#24211F] text-stone-700 dark:text-stone-300 text-xs font-bold transition cursor-pointer"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
