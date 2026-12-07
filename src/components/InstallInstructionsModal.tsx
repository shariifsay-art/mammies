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
            <span className="w-10 h-10 rounded-xl bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center font-bold">
              <Download className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-black text-[#111114] dark:text-white">
              {isAr ? 'خطوات تثبيت تطبيق ماميز على الشاشة الرئيسية' : 'Install Mammies on Home Screen'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-neutral-100 dark:bg-[#27272A] text-neutral-500 hover:text-[#111114] dark:hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex p-1 rounded-2xl bg-neutral-200/80 dark:bg-[#111114] border border-neutral-200 dark:border-white/10">
          <button
            type="button"
            onClick={() => setPlatformTab('android')}
            className={`flex-1 min-h-[42px] rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              platformTab === 'android'
                ? 'bg-[#FF7900] text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-300'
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
                ? 'bg-[#FF7900] text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-300'
            }`}
          >
            <Apple className="w-4 h-4" />
            <span>{isAr ? 'هواتف آيفون (Safari)' : 'iPhone iOS'}</span>
          </button>
        </div>

        <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
          {platformTab === 'android' ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-[#FF7900]/10 border border-[#FF7900]/30 text-xs text-[#111114] dark:text-neutral-200 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#FF7900] shrink-0" />
                <span>طريقة مضمونة وثابتة لظهور أيقونة التطبيق بشكل دائم على أندرويد</span>
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10">
                  <span className="w-6 h-6 rounded-lg bg-[#FF7900]/15 text-[#FF7900] font-mono font-bold flex items-center justify-center shrink-0">1</span>
                  <div>
                    <strong className="block font-black text-[#111114] dark:text-white">افتح متصفح Google Chrome</strong>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-0.5">تأكد من فتح رابط التطبيق داخل متصفح كروم الأساسي على هاتفك.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10">
                  <span className="w-6 h-6 rounded-lg bg-[#FF7900]/15 text-[#FF7900] font-mono font-bold flex items-center justify-center shrink-0">2</span>
                  <div>
                    <strong className="block font-black text-[#111114] dark:text-white">اضغط على زر القائمة (⋮) الثلاث نقاط</strong>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-0.5">ستجدها في أعلى الزاوية اليمنى أو اليسرى لمتصفح كروم.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10">
                  <span className="w-6 h-6 rounded-lg bg-[#FF7900]/15 text-[#FF7900] font-mono font-bold flex items-center justify-center shrink-0">3</span>
                  <div>
                    <strong className="block font-black text-[#111114] dark:text-white">اختر «الإضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق»</strong>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-0.5">انقر عليها ثم أكد التثبيت بالضغط على «إضافة» أو «تثبيت» (Install).</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10">
                  <span className="w-6 h-6 rounded-lg bg-[#FF7900]/15 text-[#FF7900] font-mono font-bold flex items-center justify-center shrink-0">4</span>
                  <div>
                    <strong className="block font-black text-[#111114] dark:text-white">مبروك! الأيقونة أصبحت على شاشتك الرئيسية</strong>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-0.5">يفتح التطبيق في شاشة كاملة وبدون شريط متصفح وبكفاءة تامة.</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-[#FF7900]/10 border border-[#FF7900]/30 text-xs text-[#111114] dark:text-neutral-200 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#FF7900] shrink-0" />
                <span>خطوات التثبيت على هواتف آيفون (iOS Safari)</span>
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10">
                  <span className="w-6 h-6 rounded-lg bg-[#FF7900]/15 text-[#FF7900] font-mono font-bold flex items-center justify-center shrink-0">1</span>
                  <div>
                    <strong className="block font-black text-[#111114] dark:text-white">افتح الرابط في متصفح Safari</strong>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-0.5">تأكد من استخدام متصفح سفاري الافتراضي على أجهزة آيفون.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10">
                  <span className="w-6 h-6 rounded-lg bg-[#FF7900]/15 text-[#FF7900] font-mono font-bold flex items-center justify-center shrink-0">2</span>
                  <div>
                    <strong className="block font-black text-[#111114] dark:text-white">اضغط على زر المشاركة (Share)</strong>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-0.5">ستجد الأيقونة أسفل الشاشة (مربع يخرج منه سهم للأعلى).</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10">
                  <span className="w-6 h-6 rounded-lg bg-[#FF7900]/15 text-[#FF7900] font-mono font-bold flex items-center justify-center shrink-0">3</span>
                  <div>
                    <strong className="block font-black text-[#111114] dark:text-white">اختر «إضافة إلى الشاشة الرئيسية»</strong>
                    <p className="text-neutral-500 dark:text-neutral-400 text-xs mt-0.5">مرر للأسفل في خيارات القائمة وانقر عليها ثم اضغط «إضافة» (Add).</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-neutral-200 dark:border-white/10 flex flex-col sm:flex-row gap-2.5">
          {isInstallable && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex-1 py-3 px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer"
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
