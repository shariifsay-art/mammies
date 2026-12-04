import React, { useRef } from 'react';
import { Download, ShieldCheck, Heart, Wrench, Smartphone, FileText, MessageCircle } from 'lucide-react';
import { Theme } from '../utils/translations';
import { useFirebase } from '../contexts/FirebaseContext';

interface FooterProps {
  onOpenInstallModal: () => void;
  onOpenInstallInstructions?: () => void;
  onOpenDisclaimer?: () => void;
  onOpenPwaDiagnostics?: () => void;
  onOpenAdminPortal?: () => void;
  theme?: Theme;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenInstallModal,
  onOpenInstallInstructions,
  onOpenDisclaimer,
  onOpenPwaDiagnostics,
  onOpenAdminPortal,
}) => {
  const { appConfig } = useFirebase();
  const tapCountRef = useRef(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const rawWhatsapp = appConfig.customerServiceWhatsapp || '201100460241';
  const digitsWhatsapp = rawWhatsapp.replace(/[^0-9]/g, '');
  const cleanWhatsapp =
    digitsWhatsapp.startsWith('01') && digitsWhatsapp.length === 11
      ? `2${digitsWhatsapp}`
      : digitsWhatsapp || '201100460241';
  const displayWhatsapp =
    cleanWhatsapp.startsWith('20') && cleanWhatsapp.length === 12
      ? cleanWhatsapp.slice(1)
      : cleanWhatsapp;
  const walletNumber = appConfig.vodafoneCashNumber || '01100460241';

  const handleTripleTapOwner = () => {
    if (!onOpenAdminPortal) return;
    tapCountRef.current += 1;
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }
    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      onOpenAdminPortal();
      return;
    }
    resetTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 1500);
  };

  return (
    <footer className="border-t border-[#FF7900]/30 orange-luxury-card py-10 px-4 sm:px-6 lg:px-8 text-sm transition-colors duration-200">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1.5 text-center sm:text-right">
          <div className="flex items-center justify-center sm:justify-start gap-2 font-black text-base text-white">
            <Heart className="w-5 h-5 text-[#FF7900] fill-current" strokeWidth={2.25} />
            <span>mamiz · رعاية الأم والأسرة</span>
          </div>
          <p className="text-orange-100/90 max-w-lg leading-relaxed text-xs sm:text-sm">
            تطبيق ويب تقدمي لمتابعة الرضيع والحمل، أدوات التربية للأبناء، وأمان الأسرة مع تثبيت مباشر من المتصفح.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5">
          {onOpenInstallInstructions && (
            <button
              type="button"
              onClick={onOpenInstallInstructions}
              className="min-h-[44px] px-4 rounded-xl orange-luxury-subcard hover:border-[#FF7900] text-orange-50 font-bold text-xs transition flex items-center gap-2 cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              <span>خطوات تثبيت الشاشة الرئيسية</span>
            </button>
          )}

          {onOpenDisclaimer && (
            <button
              type="button"
              onClick={onOpenDisclaimer}
              className="min-h-[44px] px-4 rounded-xl orange-luxury-subcard hover:border-[#FF7900] text-orange-50 font-bold text-xs transition flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              <span>إخلاء المسؤولية القانونية</span>
            </button>
          )}

          {onOpenPwaDiagnostics && (
            <button
              type="button"
              onClick={onOpenPwaDiagnostics}
              className="min-h-[44px] px-4 rounded-xl orange-luxury-subcard hover:border-[#FF7900] text-orange-50 font-bold text-xs transition flex items-center gap-2 cursor-pointer"
            >
              <Wrench className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              <span>أدوات الكاش والتشخيص</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenInstallModal}
            className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer shrink-0 shadow-md"
          >
            <Download className="w-4 h-4" strokeWidth={2.25} />
            <span>تثبيت تطبيق mamiz</span>
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto mt-8 pt-6 border-t border-[#FF7900]/25 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-orange-100/80">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
            <span>يعمل مباشرة من المتصفح بدون متاجر خارجية</span>
          </div>
          <a
            href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
              'السلام عليكم، أستفسر عن تطبيق ماميز'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-xs"
          >
            <MessageCircle className="w-3.5 h-3.5" strokeWidth={2.25} />
            <span>واتساب والمحفظة: <span className="font-mono">{walletNumber === displayWhatsapp ? displayWhatsapp : `${displayWhatsapp} / ${walletNumber}`}</span></span>
          </a>
        </div>
        <div className="flex items-center gap-3">
          {onOpenAdminPortal && (
            <button
              type="button"
              onClick={handleTripleTapOwner}
              className="w-3.5 h-3.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] ring-2 ring-white/30 opacity-85 hover:opacity-100 transition inline-block cursor-pointer shrink-0"
              aria-label="Portal Access"
            />
          )}
          <span>يعمل على Chrome و Safari و Edge و Samsung Internet</span>
        </div>
      </div>
    </footer>
  );
};
