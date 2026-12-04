import React, { useState } from 'react';
import {
  MessageCircle,
  Phone,
  X,
  Send,
  Sparkles,
  Headphones,
  CheckCircle2,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { Language, Theme } from '../utils/translations';

interface CustomerSupportWidgetProps {
  language?: Language;
  theme?: Theme;
  onOpenClinic?: () => void;
}

export const CustomerSupportWidget: React.FC<CustomerSupportWidgetProps> = ({
  language = 'ar',
  theme = 'light',
  onOpenClinic,
}) => {
  const { appConfig } = useFirebase();
  const [isOpen, setIsOpen] = useState(false);
  const [inquiryText, setInquiryText] = useState('');
  const [sentSuccess, setSentSuccess] = useState(false);

  const isAr = language === 'ar';
  const isDark = theme === 'dark';

  if (!appConfig.customerServiceEnabled) {
    return null;
  }

  const rawWhatsapp = appConfig.customerServiceWhatsapp || '201100460241';
  const digitsWhatsapp = rawWhatsapp.replace(/[^0-9]/g, '');
  const cleanWhatsapp = digitsWhatsapp.startsWith('01') && digitsWhatsapp.length === 11
    ? `2${digitsWhatsapp}`
    : digitsWhatsapp || '201100460241';
  const rawPhone = appConfig.customerServicePhone || '01100460241';
  const displayWhatsapp = cleanWhatsapp.startsWith('20') && cleanWhatsapp.length === 12
    ? cleanWhatsapp.slice(1)
    : cleanWhatsapp;

  const handleSendToWhatsApp = (customMsg?: string) => {
    const text = (customMsg || inquiryText).trim();
    const finalMsg = text
      ? `السلام عليكم، استفسار بخصوص تطبيق ماميز: ${text}`
      : 'السلام عليكم، أحتاج مساعدة واستفسار بخصوص تطبيق ماميز.';
    const encoded = encodeURIComponent(finalMsg);
    const waUrl = `https://wa.me/${cleanWhatsapp}?text=${encoded}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setSentSuccess(true);
    setTimeout(() => setSentSuccess(false), 3000);
  };

  return (
    <>
      {/* Floating Support Trigger Button */}
      {!isOpen && (
        <div className="fixed bottom-20 left-4 sm:bottom-24 sm:left-6 z-40">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label={isAr ? 'صندوق حوار خدمة العملاء' : 'Customer Service'}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#0F766E] hover:bg-teal-800 text-white shadow-xl hover:shadow-2xl transition duration-200 cursor-pointer border border-teal-500/30 group"
          >
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-300 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-200"></span>
            </span>
            <Headphones className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
            <span className="text-xs font-bold hidden sm:inline">
              {isAr ? 'خدمة العملاء' : 'Support'}
            </span>
          </button>
        </div>
      )}

      {/* Customer Service Dialog Box */}
      {isOpen && (
        <div className="fixed inset-0 sm:inset-auto sm:bottom-20 sm:left-6 z-50 flex items-end sm:items-auto justify-center sm:justify-start p-3 sm:p-0">
          <div
            className={`w-full max-w-sm rounded-3xl shadow-2xl border flex flex-col overflow-hidden transition-all animate-in fade-in zoom-in-95 duration-200 ${
              isDark
                ? 'bg-[#1B1917] border-[#2E2A27] text-stone-100'
                : 'bg-white border-stone-200 text-stone-900'
            }`}
            dir={isAr ? 'rtl' : 'ltr'}
          >
            {/* Header */}
            <div className="p-4 bg-linear-to-r from-[#0F766E] to-teal-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-black">
                    {isAr ? 'صندوق خدمة عملاء ماميز' : 'Mammies Customer Care'}
                  </h3>
                  <div className="flex items-center gap-1.5 text-[10px] text-teal-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-300 inline-block"></span>
                    <span>
                      {isAr ? `واتساب: ${displayWhatsapp}` : `WhatsApp: ${displayWhatsapp}`}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition text-white"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-4 space-y-3.5 text-xs">
              {/* Welcome Message from App Owner */}
              <div
                className={`p-3 rounded-2xl border text-xs leading-relaxed ${
                  isDark
                    ? 'bg-[#12100F] border-[#2E2A27] text-stone-300'
                    : 'bg-[#FAF8F5] border-stone-200 text-stone-700'
                }`}
              >
                {appConfig.customerServiceWelcomeMsg ||
                  'أهلاً بكِ في خدمة عملاء ماميز! كيف يمكننا مساعدتك اليوم؟ يسعدنا الإجابة على استفساراتكِ ومساعدتكِ في الاشتراك أو ربط الهواتف.'}
              </div>

              {/* Quick Communication Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleSendToWhatsApp()}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer transition text-[11px] shadow-xs"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{isAr ? `واتساب (${displayWhatsapp})` : `WhatsApp`}</span>
                </button>

                <a
                  href={`tel:${rawPhone}`}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-900 text-white font-bold flex items-center justify-center gap-1.5 text-[11px] transition"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? `اتصال (${rawPhone})` : `Call (${rawPhone})`}</span>
                </a>
              </div>

              <div className="px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
                <span>{isAr ? 'واتساب خدمة العملاء والمحفظة:' : 'Support & Wallet:'}</span>
                <span className="font-mono font-black">{displayWhatsapp}</span>
              </div>

              {/* Instant Smart Clinic Shortcut */}
              {onOpenClinic && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenClinic();
                  }}
                  className={`w-full p-2.5 rounded-xl border text-start flex items-center justify-between gap-2 transition cursor-pointer ${
                    isDark
                      ? 'bg-[#12100F] border-teal-900/60 hover:border-teal-700 text-stone-300'
                      : 'bg-teal-50/70 border-teal-200 hover:border-teal-400 text-stone-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
                    <div>
                      <div className="font-bold text-[11px]">
                        {isAr ? 'اسألي الطبيبة الذكية د. مريم' : 'Ask Dr. Mariam Smart AI'}
                      </div>
                      <div className="text-[10px] text-stone-500 dark:text-stone-400">
                        {isAr ? 'استشارات طبية وتربوية فورية 24 ساعة' : 'Instant 24/7 pediatric answers'}
                      </div>
                    </div>
                  </div>
                  <span className="text-teal-600 dark:text-teal-400 font-bold text-xs">←</span>
                </button>
              )}

              {/* Inquiry Input Box */}
              <div className="space-y-1.5 pt-1 border-t border-stone-200 dark:border-[#2E2A27]">
                <label className="text-[11px] font-bold text-stone-600 dark:text-stone-300 block">
                  {isAr ? 'أو اكتبي استفساركِ وسنرد فوراً:' : 'Or type your question:'}
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={inquiryText}
                    onChange={(e) => setInquiryText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendToWhatsApp();
                    }}
                    placeholder={isAr ? 'اكتبي سؤالكِ هنا...' : 'Type your question...'}
                    className={`flex-1 min-h-[38px] px-3 rounded-xl border text-xs ${
                      isDark
                        ? 'bg-[#12100F] border-[#2E2A27] text-stone-100 placeholder-stone-500'
                        : 'bg-[#FAF8F5] border-stone-200 text-stone-900 placeholder-stone-400'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => handleSendToWhatsApp()}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#0F766E] hover:bg-teal-800 text-white font-bold flex items-center justify-center cursor-pointer transition shrink-0"
                    title={isAr ? 'إرسال إلى واتساب الإدارة' : 'Send'}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>

                {sentSuccess && (
                  <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold mt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تم فتح تطبيق واتساب للتواصل!' : 'Opened WhatsApp!'}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
