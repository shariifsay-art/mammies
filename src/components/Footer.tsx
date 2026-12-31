import React, { useRef } from 'react';
import {
  Download,
  ShieldCheck,
  Heart,
  Wrench,
  Smartphone,
  FileText,
  MessageCircle,
  MapPin,
  Mail,
  Tag,
  RefreshCw,
} from 'lucide-react';
import { Theme } from '../utils/translations';
import { useFirebase } from '../contexts/FirebaseContext';
import type { CompliancePageId } from '../utils/complianceRoute';

interface FooterProps {
  onOpenInstallModal: () => void;
  onOpenInstallInstructions?: () => void;
  onOpenDisclaimer?: () => void;
  onOpenCompliancePage?: (page: CompliancePageId) => void;
  onOpenPwaDiagnostics?: () => void;
  onOpenAdminPortal?: () => void;
  theme?: Theme;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenInstallModal,
  onOpenInstallInstructions,
  onOpenDisclaimer,
  onOpenCompliancePage,
  onOpenPwaDiagnostics,
  onOpenAdminPortal,
}) => {
  const { appConfig } = useFirebase();
  const tapCountRef = useRef(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const rawWhatsapp = appConfig.customerServiceWhatsapp || '201220711637';
  const digitsWhatsapp = rawWhatsapp.replace(/[^0-9]/g, '');
  const cleanWhatsapp =
    digitsWhatsapp.startsWith('01') && digitsWhatsapp.length === 11
      ? `2${digitsWhatsapp}`
      : digitsWhatsapp || '201220711637';

  const rawSupportContact = (appConfig.supportContact || '').trim();
  const supportEmail =
    rawSupportContact.includes('@') && rawSupportContact.toLowerCase() !== 'support@mammies.app'
      ? rawSupportContact
      : 'shariifsay@gmail.com';
  const supportPhone = appConfig.customerServicePhone || '01220711637';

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

  const handleComplianceLink = (
    e: React.MouseEvent<HTMLAnchorElement>,
    page: CompliancePageId
  ) => {
    if (onOpenCompliancePage) {
      e.preventDefault();
      onOpenCompliancePage(page);
    }
  };

  return (
    <footer className="border-t border-[#FF7900]/30 bg-[#111114] text-white py-10 px-4 sm:px-6 lg:px-8 text-sm transition-colors duration-200">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1.5 text-center sm:text-right">
          <div className="flex items-center justify-center sm:justify-start gap-2 font-black text-base text-white">
            <Heart className="w-5 h-5 text-[#FF7900] fill-current" strokeWidth={2.25} />
            <span>ماميز (Mammies) · رعاية الأم والأسرة</span>
          </div>
          <p className="text-neutral-300 max-w-lg leading-relaxed text-xs sm:text-sm">
            تطبيق متكامل لمتابعة الرضيع والحمل، أدوات التربية للأبناء، وأمان الأسرة بكل سهولة.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5">
          {onOpenInstallInstructions && (
            <button
              type="button"
              onClick={onOpenInstallInstructions}
              className="min-h-[44px] px-4 rounded-xl orange-luxury-subcard text-white font-bold text-xs transition flex items-center gap-2 cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              <span>خطوات تثبيت الشاشة الرئيسية</span>
            </button>
          )}

          {onOpenDisclaimer && (
            <button
              type="button"
              onClick={onOpenDisclaimer}
              className="min-h-[44px] px-4 rounded-xl orange-luxury-subcard text-white font-bold text-xs transition flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              <span>إخلاء المسؤولية القانونية</span>
            </button>
          )}

          {onOpenPwaDiagnostics && (
            <button
              type="button"
              onClick={onOpenPwaDiagnostics}
              className="min-h-[44px] px-4 rounded-xl orange-luxury-subcard text-white font-bold text-xs transition flex items-center gap-2 cursor-pointer"
            >
              <Wrench className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              <span>تحديث وصيانة التطبيق</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenInstallModal}
            className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Download className="w-4 h-4" strokeWidth={2.25} />
            <span>تثبيت تطبيق ماميز (Mammies)</span>
          </button>
        </div>
      </div>

      {/* CBE Compliance Bar: Direct Official Links + Egypt Address & Email */}
      <div className="max-w-6xl mx-auto mt-6 pt-5 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center text-xs">
        <div className="lg:col-span-6 space-y-1.5 text-center sm:text-right text-neutral-300">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 font-bold">
            <MapPin className="w-3.5 h-3.5 text-[#FF7900] shrink-0" />
            <span>جمهورية مصر العربية — القاهرة، المقطم</span>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-neutral-300">
            <a href={`mailto:${supportEmail}`} className="inline-flex items-center gap-1.5 hover:text-[#FF7900] transition" dir="ltr">
              <Mail className="w-3.5 h-3.5 text-[#FF7900]" />
              <span>{supportEmail}</span>
            </a>
            <span aria-hidden="true">•</span>
            <span dir="ltr">هاتف الدعم: {supportPhone}</span>
          </div>
        </div>

        <nav
          aria-label="الروابط القانونية والأسعار"
          className="lg:col-span-6 flex flex-wrap items-center justify-center lg:justify-end gap-2"
        >
          <a
            href="/pricing"
            onClick={(e) => handleComplianceLink(e, 'pricing')}
            className="group min-h-[40px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#FF7900] text-white font-bold transition inline-flex items-center gap-1.5"
          >
            <Tag className="w-3.5 h-3.5 text-[#FF7900] group-hover:text-white transition-colors" />
            <span>الباقات والأسعار</span>
          </a>
          <a
            href="/refund"
            onClick={(e) => handleComplianceLink(e, 'refund')}
            className="group min-h-[40px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#FF7900] text-white font-bold transition inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#FF7900] group-hover:text-white transition-colors" />
            <span>سياسة الاستبدال والاسترجاع</span>
          </a>
          <a
            href="/terms"
            onClick={(e) => handleComplianceLink(e, 'terms')}
            className="group min-h-[40px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#FF7900] text-white font-bold transition inline-flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-[#FF7900] group-hover:text-white transition-colors" />
            <span>الشروط والأحكام</span>
          </a>
          <a
            href="/privacy"
            onClick={(e) => handleComplianceLink(e, 'privacy')}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#FF7900] text-white font-bold transition inline-flex items-center"
          >
            <span>سياسة الخصوصية</span>
          </a>
          <a
            href="/contact"
            onClick={(e) => handleComplianceLink(e, 'contact')}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#FF7900] text-white font-bold transition inline-flex items-center"
          >
            <span>تواصل معنا</span>
          </a>
        </nav>
      </div>

      <div className="max-w-6xl mx-auto mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-400">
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#FF7900] text-white font-bold transition"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#FF7900]" strokeWidth={2.25} />
            <span>تواصل عبر واتساب</span>
          </a>
        </div>
        <div className="flex items-center gap-3">
          {onOpenAdminPortal && (
            <button
              type="button"
              onClick={handleTripleTapOwner}
              className="w-3 h-3 rounded-full bg-[#FF7900]/45 hover:bg-[#FF7900] ring-2 ring-white/15 opacity-75 hover:opacity-100 transition inline-block cursor-pointer shrink-0"
              aria-label="Portal Access"
            />
          )}
          <span>يعمل على Chrome و Safari و Edge و Samsung Internet</span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto mt-4 text-center">
        <a
          href="/about-developer"
          onClick={(e) => handleComplianceLink(e, 'about-developer')}
          className="text-[11px] text-neutral-400/75 hover:text-neutral-300 transition"
          dir="ltr"
        >
          About the developer
        </a>
      </div>
    </footer>
  );
};
