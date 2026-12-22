import React, { useState } from 'react';
import {
  X,
  Mail,
  Lock,
  ShieldCheck,
  Sparkles,
  LogIn,
  ExternalLink,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useFirebase, buildChromeIntentUrl } from '../contexts/FirebaseContext';
import { Language } from '../utils/translations';
import { submitVisitorLead } from '../utils/visitorTracking';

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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  if (!isAuthModalOpen) return null;

  const isAr = language === 'ar';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (mode === 'signup') {
      const derivedName = cleanEmail.split('@')[0] || '';
      const createdUser = await signUpWithEmail(derivedName, cleanEmail, password);
      if (createdUser && cleanEmail) {
        void submitVisitorLead({
          contactInput: cleanEmail,
          name: createdUser.displayName || derivedName || undefined,
          source: 'auth_signup',
        }).catch(() => {});
      }
    } else {
      await signInWithEmail(cleanEmail, password);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      dir={isAr ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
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
                {isAr ? 'النسخة الحالية مجانية بالكامل' : 'Currently Free Trial'}
              </div>
              <h3 id="auth-modal-title" className="text-sm sm:text-base font-black text-white truncate">
                {mode === 'signup'
                  ? isAr
                    ? 'افتحي حسابكِ المجاني (خطوة واحدة)'
                    : 'Create Your Free Account'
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
          {/* Primary Fast Path: Google button first for normal browsers */}
          {!isInAppBrowser ? (
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              disabled={authLoading}
              className="w-full min-h-[48px] rounded-2xl bg-[#111114] dark:bg-white hover:opacity-95 text-white dark:text-[#111114] text-sm font-black flex items-center justify-center gap-2.5 cursor-pointer transition shadow-sm disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 text-[#FF7900]" />
              <span>{isAr ? 'المتابعة بحساب Google (الأسهل)' : 'Continue with Google'}</span>
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-[#FFF4EB] dark:bg-[#FF7900]/12 border border-[#FF7900]/40 text-xs leading-relaxed text-[#111114] dark:text-neutral-200 space-y-2">
              <div>
                <strong className="text-[#FF7900] block mb-0.5">
                  {isAr ? 'داخلة من فيسبوك أو تيك توك؟' : 'In-app browser notice:'}
                </strong>
                <span>
                  {isAr
                    ? 'اكتبي إيميلك وباسورد تحت مباشرة بدون ما تخرجي من التطبيق، أو افتحي في Chrome لدخول Google.'
                    : 'Use the quick Email & Password form below, or open in Chrome for Google Sign-In.'}
                </span>
              </div>
              {isAndroid && (
                <a
                  href={buildChromeIntentUrl(appUrl)}
                  className="w-full min-h-[40px] rounded-xl bg-[#111114] text-white text-xs font-black flex items-center justify-center gap-2 transition hover:opacity-95"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#FF7900]" />
                  <span>{isAr ? 'فتح في Chrome لدخول Google' : 'Open in Chrome'}</span>
                </a>
              )}
            </div>
          )}

          {/* Subtle Divider */}
          <div className="relative flex items-center">
            <div className="flex-grow border-t border-neutral-200 dark:border-white/10" />
            <span className="shrink mx-3 text-[11px] font-bold text-neutral-400">
              {isAr ? 'أو بالبريد الإلكتروني (خانتين فقط)' : 'OR WITH EMAIL'}
            </span>
            <div className="flex-grow border-t border-neutral-200 dark:border-white/10" />
          </div>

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
              {isAr ? 'لديّ حساب' : 'Sign In'}
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-300 dark:border-rose-800/60 text-xs font-bold text-rose-800 dark:text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {/* Minimal 2-Field Form (Email + Password) */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                aria-label={isAr ? 'البريد الإلكتروني' : 'Email'}
                className="w-full min-h-[48px] ps-10 pe-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isAr ? 'كلمة مرور (6 أحرف أو أكثر)' : 'Password (min 6 chars)'}
                aria-label={isAr ? 'كلمة المرور' : 'Password'}
                className="w-full min-h-[48px] ps-10 pe-12 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? (isAr ? 'إخفاء كلمة المرور' : 'Hide password') : isAr ? 'إظهار كلمة المرور' : 'Show password'}
                className="w-10 h-10 flex items-center justify-center text-neutral-500 hover:text-[#111114] dark:hover:text-white absolute end-1 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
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
                    ? 'جارٍ الدخول...'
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
          </form>

          <p className="text-[11px] font-bold text-center text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {isAr
              ? 'بدون كارت بنكي · بعد الدخول افتحي «رادار الأسرة» للحصول على كود الأسرة وربط هاتف طفلكِ.'
              : 'No card needed · After signing in, open Family Radar to get your Family Code.'}
          </p>
        </div>
      </div>
    </div>
  );
};
