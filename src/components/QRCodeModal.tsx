import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Copy, Check, Smartphone } from 'lucide-react';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  appUrl: string;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({ isOpen, onClose, appUrl }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(appUrl || window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md bg-white dark:bg-[#1B1917] text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-[#2E2A27] rounded-3xl shadow-2xl overflow-hidden p-6 text-center space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-4 left-4 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-stone-500 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-[#24211F] transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-12 h-12 rounded-2xl bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
          <Smartphone className="w-6 h-6" />
        </div>

        <div>
          <h3 id="qr-modal-title" className="text-lg font-black">
            امسح الكود لتثبيت التطبيق على الموبايل
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 max-w-xs mx-auto leading-relaxed">
            افتح كاميرا هاتفك ووجّه العدسة نحو هذا الرمز لفتح رابط التثبيت فوراً.
          </p>
        </div>

        <div className="inline-block p-4 bg-white rounded-2xl border border-stone-200 shadow-sm">
          <QRCodeSVG
            value={appUrl || window.location.href}
            size={190}
            level="H"
            includeMargin={true}
            imageSettings={{
              src: '/icon.svg',
              x: undefined,
              y: undefined,
              height: 40,
              width: 40,
              excavate: true,
            }}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 p-1.5 bg-[#F3EFE8] dark:bg-[#24211F] rounded-xl border border-stone-200 dark:border-[#2E2A27]">
            <input
              type="text"
              readOnly
              value={appUrl || window.location.href}
              className="bg-transparent text-xs text-stone-700 dark:text-stone-300 px-2 flex-1 focus:outline-none overflow-hidden text-ellipsis text-left font-mono"
              dir="ltr"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[36px] px-3 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-bold shrink-0 transition flex items-center gap-1 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>نسخ الرابط</span>
                </>
              )}
            </button>
          </div>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            يمكنك إرسال هذا الرابط عبر واتساب لهاتفك لتثبيته بنقرة واحدة.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#F3EFE8] dark:bg-[#24211F] hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 text-xs font-bold transition cursor-pointer"
        >
          إغلاق النافذة
        </button>
      </div>
    </div>
  );
};
