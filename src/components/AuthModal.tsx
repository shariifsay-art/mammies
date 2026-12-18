import React, { useState } from 'react';
import {
  X,
  Mail,
  Lock,
  User as UserIcon,
  ShieldCheck,
  Sparkles,
  LogIn,
  ExternalLink,
  AlertCircle,
  Phone,
} from 'lucide-react';
import { useFirebase, buildChromeIntentUrl } from '../contexts/FirebaseContext';
import { Language } from '../utils/translations';
import { parseVisitorLeadContact, submitVisitorLead } from '../utils/visitorTracking';

interface AuthModalProps {
  language: Language;
  appUrl: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({ language, appUrl }) => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    signUpWithEmail,
    signInWithEmail,
    signInWithGoogle,
    authLoading,
    authError,
    clearAuthError,
    isInAppBrowser,
    isAndroid,
  } = useFirebase();

  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [savedLeadForContact, setSavedLeadForContact] = useState('');

  if (!isAuthModalOpen) return null;

  const isAr = language === 'ar';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'signup') {
      const trimmedWa = whatsapp.trim();
      const parsedWa = trimmedWa ? parseVisitorLeadContact(trimmedWa) : null;
      if (parsedWa && savedLeadForContact !== parsedWa.contact) {
        setSavedLeadForContact(parsedWa.contact);
        void submitVisitorLead({
          contactInput: trimmedWa,
          name: name.trim() || undefined,
          source: 'auth_signup',
        }).catch(() => {});
      }

      const createdUser = await signUpWithEmail(name, email, password);
      if (createdUser) {
        if (!parsedWa && email.trim() && savedLeadForContact !== email.trim().toLowerCase()) {
          setSavedLeadForContact(email.trim().toLowerCase());
          void submitVisitorLead({
            contactInput: email.trim(),
            name: name.trim() || createdUser.displayName || undefined,
            source: 'auth_signup',
          }).catch(() => {});
        }
        setWhatsapp('');
      }
    } else {
      await signInWithEmail(email, password);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/15 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-[#111114] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-[#FF7900]/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-[#FF7900] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-black text-[#FF7900]">
                {isAr ? 'النسخة الحالية مجانية للتجربة' : 'Free Trial Version'}
              </div>
              <h3 className="text-sm sm:text-base font-black text-white truncate">
                {mode === 'signup'
                  ? isAr
                    ? 'أنشئي حساب ولي الأمر مجاناً'
                    : 'Create Parent Account'
                  : isAr
                  ? 'تسجيل الدخول إلى حسابكِ'
                  : 'Sign In to Mammies'}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              clearAuthError();
              closeAuthModal();
            }}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Honest Onboarding Note */}
          <div className="p-3 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            {isAr
              ? 'التسجيل يكون بالبريد الإلكتروني وكلمة المرور أو بحساب Google. بعد الدخول مباشرة، افتحي «رادار الأسرة» للحصول على كود الأسرة وربط هاتف الطفل.'
              : 'Sign up with Email & Password or Google. Once inside, open Family Radar to get your Family Code and link your child phone.'}
          </div>

          {/* In-App Browser Reassurance */}
          {isInAppBrowser && (
            <div className="p-3 rounded-2xl bg-[#FFF4EB] dark:bg-[#FF7900]/12 border border-[#FF7900]/40 text-xs leading-relaxed text-[#111114] dark:text-neutral-200">
              <strong className="text-[#FF7900] block mb-0.5">
                {isAr ? 'ملاحظة لمستخدمات فيسبوك وتيك توك:' : 'In-app browser notice:'}
              </strong>
              <span>
                {isAr
                  ? 'متصفح فيسبوك وتيك توك قد يمنع نافذة Google، لذا سجلي هنا بالبريد وكلمة المرور مباشرة بدون مغادرة التطبيق.'
                  : 'In-app browsers may block Google popups; register directly here using Email & Password.'}
              </span>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 gap-1 text-xs font-black">
            <button
              type="button"
              onClick={() => {
                clearAuthError();
                setMode('signup');
              }}
              className={`min-h-[44px] rounded-xl transition cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#FF7900] text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-300'
              }`}
            >
              {isAr ? 'حساب جديد مجاني' : 'Create Free Account'}
            </button>
            <button
              type="button"
              onClick={() => {
                clearAuthError();
                setMode('login');
              }}
              className={`min-h-[44px] rounded-xl transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#111114] dark:bg-white text-white dark:text-[#111114] shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-300'
              }`}
            >
              {isAr ? 'لديّ حساب بالفعل' : 'Sign In'}
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-300 dark:border-rose-800/60 text-xs font-bold text-rose-800 dark:text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {/* Email & Password Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isAr ? 'الاسم (مثال: أم آدم)' : 'Your Name'}
                    className="w-full min-h-[46px] ps-10 pe-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
                  />
                </div>

                <div className="relative">
                  <Phone className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    dir="ltr"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder={isAr ? 'رقم الواتساب للدعم والمتابعة (اختياري)' : 'WhatsApp for support (optional)'}
                    className="w-full min-h-[46px] ps-10 pe-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
                  />
                </div>
              </>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full min-h-[46px] ps-10 pe-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isAr ? 'كلمة المرور (6 أحرف فأكثر)' : 'Password (min 6 chars)'}
                className="w-full min-h-[46px] ps-10 pe-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[48px] rounded-xl orange-luxury-accent hover:opacity-95 text-white text-sm font-black transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-md"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {authLoading
                  ? isAr
                    ? 'جارٍ التسجيل...'
                    : 'Please wait...'
                  : mode === 'signup'
                  ? isAr
                    ? 'ابدئي مجاناً الآن'
                    : 'Start Free Now'
                  : isAr
                  ? 'دخول إلى حسابي'
                  : 'Sign In'}
              </span>
            </button>

            {mode === 'signup' && (
              <p className="text-[11px] font-bold text-center text-neutral-500 dark:text-neutral-400">
                {isAr
                  ? 'النسخة الحالية مجانية للتجربة والتسويق · بدون بطاقة بنكية'
                  : 'Free trial version · No card required'}
              </p>
            )}
          </form>

          {/* Divider + Optional Google Sign-In or Chrome Open */}
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-neutral-200 dark:border-white/10" />
            <span className="shrink mx-3 text-[11px] font-bold text-neutral-400">
              {isAr ? 'أو' : 'OR'}
            </span>
            <div className="flex-grow border-t border-neutral-200 dark:border-white/10" />
          </div>

          {isInAppBrowser && isAndroid ? (
            <a
              href={buildChromeIntentUrl(appUrl)}
              className="w-full min-h-[44px] rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white text-xs font-black flex items-center justify-center gap-2 transition"
            >
              <ExternalLink className="w-4 h-4 text-[#FF7900]" />
              <span>{isAr ? 'فتح التطبيق في متصفح Chrome لدخول Google' : 'Open in Chrome for Google Sign-In'}</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              disabled={authLoading}
              className="w-full min-h-[44px] rounded-xl bg-[#F5F5F7] dark:bg-[#111114] hover:border-[#FF7900] border border-neutral-200 dark:border-white/10 text-[#111114] dark:text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 text-[#FF7900]" />
              <span>{isAr ? 'الدخول بحساب Google' : 'Continue with Google'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
