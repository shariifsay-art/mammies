import React, { useState } from 'react';
import {
  Mail,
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

const SUPPORT_EMAIL = 'shariifsay@gmail.com';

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

  const handleSendEmail = (customMsg?: string) => {
    const text = (customMsg || inquiryText).trim();
    const subject = encodeURIComponent('استفسار من تطبيق ماميز (Mammies)');
    const body = encodeURIComponent(
      text || 'مرحباً فريق دعم ماميز، أحتاج مساعدة بخصوص حسابي.'
    );
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    setSentSuccess(true);
    setTimeout(() => setSentSuccess(false), 3000);
  };

  return (
    <>
      {/* Floating Support Trigger Button */}
      {!isOpen && (
        <div className="fixed bottom-20 start-4 sm:bottom-24 sm:start-6 z-40">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label={isAr ? 'دعم ماميز' : 'Mammies Support'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-2 px-3 sm:px-3.5 py-2.5 rounded-2xl bg-[#111114] hover:bg-[#1E1E24] text-white shadow-xl transition duration-200 cursor-pointer border border-[#FF7900]/45 group"
          >
            <Headphones className="w-4 h-4 text-[#FF7900] shrink-0 transition-transform group-hover:scale-110" />
            <span className="text-xs font-black hidden sm:inline">
              {isAr ? 'الدعم' : 'Support'}
            </span>
          </button>
        </div>
      )}

      {/* Email & Smart Assistant Support Box */}
      {isOpen && (
        <div className="fixed inset-0 sm:inset-auto sm:bottom-20 sm:start-6 z-50 flex items-end sm:items-auto justify-center sm:justify-start p-3 sm:p-0">
          <div
            className={`w-full max-w-sm rounded-3xl shadow-2xl border flex flex-col overflow-hidden transition-all animate-in fade-in zoom-in-95 duration-200 ${
              isDark
                ? 'bg-[#18181B] border-white/10 text-neutral-100'
                : 'bg-white border-neutral-200 text-[#111114]'
            }`}
            dir={isAr ? 'rtl' : 'ltr'}
          >
            {/* Header */}
            <div className="p-4 bg-[#111114] border-b border-[#FF7900]/30 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FF7900]/15 border border-[#FF7900]/35 flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5 text-[#FF7900]" />
                </div>
                <div>
                  <h3 className="text-sm font-black">
                    {isAr ? 'دعم عملاء ماميز' : 'Mammies Support'}
                  </h3>
                  <div className="text-[10px] text-[#FF7900] font-bold">
                    {isAr ? 'تواصل رسمي عبر البريد الإلكتروني' : 'Official Email Support'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition text-white shrink-0"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-4 space-y-3.5 text-xs">
              <div
                className={`p-3 rounded-2xl border text-xs leading-relaxed ${
                  isDark
                    ? 'bg-[#111114] border-white/10 text-neutral-300'
                    : 'bg-[#F5F5F7] border-neutral-200 text-neutral-700'
                }`}
              >
                {appConfig.customerServiceWelcomeMsg ||
                  'أهلاً بكِ في دعم ماميز! يسعدنا مساعدتكِ عبر البريد الرسمي أو المستشارة الذكية.'}
              </div>

              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black flex items-center justify-center gap-2 transition text-xs"
                dir="ltr"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>{SUPPORT_EMAIL}</span>
              </a>

              {onOpenClinic && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenClinic();
                  }}
                  className={`w-full p-2.5 rounded-xl border text-start flex items-center justify-between gap-2 transition cursor-pointer ${
                    isDark
                      ? 'bg-[#111114] border-white/10 hover:border-[#FF7900]/60 text-neutral-200'
                      : 'bg-[#F5F5F7] border-neutral-200 hover:border-[#FF7900] text-[#111114]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#FF7900] shrink-0" />
                    <div>
                      <div className="font-bold text-[11px]">
                        {isAr ? 'اسألي الطبيبة الذكية د. مريم' : 'Ask Dr. Mariam Smart AI'}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        {isAr ? 'إرشادات عامة للتربية والرعاية (لا تغني عن الطبيب)' : 'General parenting & care guidance'}
                      </div>
                    </div>
                  </div>
                  <span className="text-[#FF7900] font-bold text-xs">{isAr ? '←' : '→'}</span>
                </button>
              )}

              <div className="space-y-1.5 pt-1 border-t border-neutral-200 dark:border-white/10">
                <label className="text-[11px] font-bold text-neutral-600 dark:text-neutral-300 block">
                  {isAr ? 'أو اكتبي رسالتكِ لإرسالها إلى الدعم:' : 'Or send your message to support:'}
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={inquiryText}
                    onChange={(e) => setInquiryText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendEmail();
                    }}
                    placeholder={isAr ? 'اكتبي سؤالكِ هنا...' : 'Type your question...'}
                    className={`flex-1 min-h-[38px] px-3 rounded-xl border text-xs ${
                      isDark
                        ? 'bg-[#111114] border-white/15 text-neutral-100 placeholder-neutral-500'
                        : 'bg-[#F5F5F7] border-neutral-200 text-[#111114] placeholder-neutral-400'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => handleSendEmail()}
                    className="min-w-[44px] min-h-[44px] px-3.5 rounded-xl bg-[#FF7900] hover:bg-[#E56800] text-white font-bold flex items-center justify-center cursor-pointer transition shrink-0"
                    title={isAr ? 'إرسال بالبريد الإلكتروني' : 'Send email'}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>

                {sentSuccess && (
                  <div className="flex items-center gap-1.5 text-[#FF7900] text-[11px] font-bold mt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تم تجهيز الرسالة للبريد الرسمي!' : 'Draft opened in your email app!'}</span>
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
