import React, { useEffect, useState } from 'react';
import {
  Crown,
  Check,
  ShieldCheck,
  Zap,
  Wallet,
  CreditCard,
  MessageCircle,
  Copy,
  ExternalLink,
  Sparkles,
  Star,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  ArrowLeft,
  Building,
} from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import { Language, Theme } from '../utils/translations';
import { OrderHistory } from './OrderHistory';
import { buildSubscriptionWhatsAppMessage } from '../utils/subscriptionRules';

interface MammiesStoreProps {
  language?: Language;
  theme?: Theme;
  onBackToApp?: () => void;
}

export const MammiesStore: React.FC<MammiesStoreProps> = ({
  language = 'ar',
  theme = 'light',
  onBackToApp,
}) => {
  const { user, userProfile, appConfig, signInWithGoogle, authLoading } = useFirebase();
  const isAr = language === 'ar';
  const isDark = theme === 'dark';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [activeView, setActiveView] = useState<'plans' | 'orders'>('plans');
  const [selectedPlan, setSelectedPlan] = useState<'pro_1' | 'pro_2' | 'pro_3'>('pro_1');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Manual payment notification form state
  const [senderName, setSenderName] = useState(userProfile?.displayName || '');
  const [senderEmail, setSenderEmail] = useState(user?.email || userProfile?.email || '');
  const [senderPhone, setSenderPhone] = useState('');
  const [transferRefNumber, setTransferRefNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!senderName && userProfile?.displayName) {
      setSenderName(userProfile.displayName);
    }
    if (!senderEmail && (user?.email || userProfile?.email)) {
      setSenderEmail(user?.email || userProfile?.email || '');
    }
  }, [user, userProfile, senderName, senderEmail]);

  const price1Device = appConfig.plan1DevicePriceEgp || 99;
  const price2Devices = appConfig.plan2DevicesPriceEgp || 150;
  const price3Devices = appConfig.plan3DevicesPriceEgp || 200;
  const freeTrialHours = appConfig.freeTrialHours || 24;

  const currentPrice =
    selectedPlan === 'pro_1'
      ? price1Device
      : selectedPlan === 'pro_2'
      ? price2Devices
      : price3Devices;

  const currentPlanName =
    selectedPlan === 'pro_1'
      ? isAr
        ? 'باقة هاتف واحد (99 ج.م / شهرياً)'
        : 'Single Child Phone Plan (99 EGP)'
      : selectedPlan === 'pro_2'
      ? isAr
        ? 'باقة هاتفين (150 ج.م / شهرياً)'
        : 'Two Child Phones Plan (150 EGP)'
      : isAr
      ? 'باقة 3 هواتف (200 ج.م / شهرياً)'
      : 'Three Child Phones Plan (200 EGP)';

  const rawWhatsapp = appConfig.customerServiceWhatsapp || '201220711637';
  const digitsWhatsapp = rawWhatsapp.replace(/[^0-9]/g, '');
  const cleanWhatsapp = digitsWhatsapp.startsWith('01') && digitsWhatsapp.length === 11
    ? `2${digitsWhatsapp}`
    : digitsWhatsapp || '201220711637';
  const vodafoneNumber = appConfig.vodafoneCashNumber || '01100460241';
  const instapayAddress = appConfig.instapayHandle || '01100460241';
  const fawryCode = appConfig.fawryServiceCode || '78890';

  const copyToClipboard = (text: string, fieldKey: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handleManualNotificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const emailToSend = senderEmail.trim() || user?.email || '';
    if (!emailToSend) {
      setSubmitError(
        isAr
          ? 'يرجى إدخال البريد الإلكتروني المسجل في التطبيق لتفعيل الباقة لكِ.'
          : 'Please enter your registered email.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Save subscription request into Firestore for Owner dashboard review
      await addDoc(collection(db, 'subscription_requests'), {
        uid: user?.uid || 'guest',
        name: senderName.trim() || 'أم ماميز',
        email: emailToSend,
        phone: senderPhone.trim() || 'غير محدد',
        plan: selectedPlan,
        planTitle: currentPlanName,
        amountEgp: currentPrice,
        transferRefNumber: transferRefNumber.trim() || 'تحويل مباشر',
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      setSubmitSuccess(true);
    } catch (err) {
      console.error('Error saving subscription request:', err);
      setSubmitError(
        isAr
          ? 'تعذر حفظ الطلب في السحابة حالياً — يمكنك إرسال صورة الإيصال مباشرة عبر زر الواتساب الأخضر بالأسفل.'
          : 'Could not save order right now — please send receipt via WhatsApp button below.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAlreadyPro = Boolean(userProfile?.plan && userProfile.plan !== 'free');

  return (
    <div
      className={`min-h-screen py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-10 ${
        isDark ? 'text-stone-100' : 'text-stone-900'
      }`}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-[#2E2A27]">
        {onBackToApp && (
          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] hover:border-[#1D4ED8] text-stone-800 dark:text-stone-200 text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <BackIcon className="w-4 h-4 text-[#1D4ED8]" />
            <span>{isAr ? 'العودة للرئيسية' : 'Back to Home'}</span>
          </button>
        )}

        <div className="flex items-center gap-2">
          <div className="p-1 rounded-2xl bg-[#F3EFE8] dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] inline-flex items-center gap-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveView('plans')}
              className={`min-h-[36px] px-3.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
                activeView === 'plans'
                  ? 'bg-[#1D4ED8] text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>{isAr ? 'الباقات والاشتراك' : 'Plans'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('orders')}
              className={`min-h-[36px] px-3.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
                activeView === 'orders'
                  ? 'bg-[#0F766E] text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{isAr ? 'سجل طلباتي' : 'My Orders'}</span>
            </button>
          </div>
        </div>
      </div>

      {activeView === 'orders' ? (
        <OrderHistory
          language={language}
          theme={theme}
          onOpenStore={() => setActiveView('plans')}
        />
      ) : (
        <>

      {/* Hero Welcome Banner */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-black">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isAr ? 'حماية طفلكِ وراحة بالكِ تبدأ هنا' : 'Peace of Mind for Mothers'}</span>
        </span>
        <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-stone-900 dark:text-stone-50 [text-wrap:balance]">
          {isAr
            ? 'باقات ماميز لحماية الأبناء والاستشارات الذكية'
            : 'Mammies Child Safety & Smart AI Plans'}
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
          {isAr
            ? 'اختاري الباقة المناسبة لعائلتكِ، وافتحي رادار الموقع المباشر لهواتف أطفالكِ، وتحديد وقت الألعاب، مع استشارات د. مريم وأ. سلمى على مدار الساعة.'
            : 'Unlock live GPS tracking for your kids, screen time control, and 24/7 pediatric and family consultation.'}
        </p>

        {isAlreadyPro && (
          <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-300 dark:border-teal-800 text-teal-800 dark:text-teal-200 text-xs font-bold flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
            <span>
              {isAr
                ? 'حسابكِ الحالي مفعل بالفعل على باقة Pro! تستمتعين الآن بجميع المزايا.'
                : 'Your account is currently upgraded to Pro!'}
            </span>
          </div>
        )}
      </div>

      {/* Plans Pricing Grid — Luxury Dark Orange Boxes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        {/* Plan 1: Free Trial Tier (24 Hours - 2 Devices) */}
        <div className="p-6 rounded-3xl orange-luxury-card flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <span className="text-xs font-extrabold text-[#FF7900]">
                {isAr ? 'الباقة التجريبية المجانية' : 'Free Trial'}
              </span>
              <h3 className="text-xl font-black text-white">
                {isAr ? 'تجربة 24 ساعة' : '24h Trial'}
              </h3>
              <p className="text-xs sm:text-sm text-orange-100/90 leading-relaxed">
                {isAr
                  ? 'ربط حتى 2 هواتف للأبناء لمدة 24 ساعة مجاناً بالكامل لتجربة كافة المزايا.'
                  : 'Free 24h trial for 2 devices.'}
              </p>
            </div>

            <div className="text-3xl font-black font-mono text-white">
              0 <span className="text-xs font-sans text-orange-200">ج.م / 24 ساعة</span>
            </div>

            <ul className="space-y-2.5 text-xs sm:text-sm text-orange-50 pt-3 border-t border-[#FF7900]/25">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>ربط حتى 2 هواتف للأبناء</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>مجاناً تماماً لمدة 24 ساعة</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>رادار GPS المباشر وزر SOS</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>استشارات د. مريم وأ. سلمى</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onBackToApp?.()}
            className="w-full min-h-[46px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isAr ? 'ابدئي التجربة المجانية 24 ساعة الآن' : 'Start 24h Free Trial Now'}</span>
          </button>
        </div>

        {/* Plan 2: Pro 1 (99 EGP - 1 Device) */}
        <div
          className={`relative p-6 rounded-3xl orange-luxury-card flex flex-col justify-between space-y-6 transition ${
            selectedPlan === 'pro_1' ? 'ring-2 ring-[#FF7900] scale-[1.01]' : ''
          }`}
        >
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#FF7900] text-white text-[11px] font-black tracking-wide shadow-sm flex items-center gap-1 whitespace-nowrap">
            <Star className="w-3 h-3 fill-white" strokeWidth={2.25} />
            <span>{isAr ? 'هاتف واحد' : '1 Phone'}</span>
          </div>

          <div className="space-y-4 pt-1">
            <div className="space-y-1">
              <span className="text-xs font-extrabold text-[#FF7900]">
                {isAr ? 'باقة هاتف واحد' : 'Single Phone Plan'}
              </span>
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                <span>{isAr ? 'باقة هاتف طفل' : 'Pro Single'}</span>
                <Crown className="w-4 h-4 text-amber-400" strokeWidth={2.25} />
              </h3>
              <p className="text-xs sm:text-sm text-orange-100/90 leading-relaxed">
                {isAr
                  ? 'حماية وتتبع هاتف طفل واحد شهرياً مع تحكم كامل وقفل الشاشة.'
                  : 'Protect 1 child device monthly.'}
              </p>
            </div>

            <div className="space-y-0.5">
              <div className="text-3xl font-black font-mono text-white">
                {price1Device} <span className="text-xs font-sans text-orange-200">ج.م / شهرياً</span>
              </div>
              <div className="text-xs text-orange-200/80">
                {isAr ? 'هاتف طفل واحد' : '1 child device'}
              </div>
            </div>

            <ul className="space-y-2.5 text-xs sm:text-sm text-orange-50 pt-3 border-t border-[#FF7900]/25">
              <li className="flex items-center gap-2 font-bold text-white">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>ربط هاتف طفل واحد (1 جهاز)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>تتبع GPS المباشر 24/7</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>قفل الشاشة ووقت الألعاب</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>زر الاستغاثة SOS</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedPlan('pro_1');
              const el = document.getElementById('payment-transfer-box');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full min-h-[46px] rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Zap className="w-4 h-4" strokeWidth={2.25} />
            <span>{isAr ? 'اختيار باقة هاتف (99 ج.م)' : 'Select 1-Phone Plan'}</span>
          </button>
        </div>

        {/* Plan 3: Pro 2 (150 EGP - 2 Devices) */}
        <div
          className={`relative p-6 rounded-3xl orange-luxury-card flex flex-col justify-between space-y-6 transition ${
            selectedPlan === 'pro_2' ? 'ring-2 ring-[#FF7900] scale-[1.01]' : ''
          }`}
        >
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-black tracking-wide shadow-sm flex items-center gap-1 whitespace-nowrap">
            <Sparkles className="w-3 h-3" strokeWidth={2.25} />
            <span>{isAr ? 'هاتفين (150 ج.م)' : '2 Phones'}</span>
          </div>

          <div className="space-y-4 pt-1">
            <div className="space-y-1">
              <span className="text-xs font-extrabold text-[#FF7900]">
                {isAr ? 'باقة هاتفين' : 'Two Phones Plan'}
              </span>
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                <span>{isAr ? 'باقة هاتفين' : 'Pro Family'}</span>
                <Crown className="w-4 h-4 text-amber-400" strokeWidth={2.25} />
              </h3>
              <p className="text-xs sm:text-sm text-orange-100/90 leading-relaxed">
                {isAr
                  ? 'ربط وحماية هاتفين للأبناء في نفس الوقت بسعر اقتصادي.'
                  : 'Protect 2 child devices simultaneously.'}
              </p>
            </div>

            <div className="space-y-0.5">
              <div className="text-3xl font-black font-mono text-white">
                {price2Devices} <span className="text-xs font-sans text-orange-200">ج.م / شهرياً</span>
              </div>
              <div className="text-xs text-emerald-300 font-bold">
                {isAr ? 'هاتفين للأبناء في نفس الوقت' : '2 devices included'}
              </div>
            </div>

            <ul className="space-y-2.5 text-xs sm:text-sm text-orange-50 pt-3 border-t border-[#FF7900]/25">
              <li className="flex items-center gap-2 font-bold text-white">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>ربط حتى هاتفين (2 أجهزة)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>متابعة كلا الهاتفين رادار GPS</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>تحكم مستقل لكل طفل بالشاشة</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>استشارات د. مريم وأ. سلمى</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedPlan('pro_2');
              const el = document.getElementById('payment-transfer-box');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full min-h-[46px] rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Crown className="w-4 h-4" strokeWidth={2.25} />
            <span>{isAr ? 'اختيار باقة هاتفين (150 ج.م)' : 'Select 2-Phones Plan'}</span>
          </button>
        </div>

        {/* Plan 4: Pro 3 (200 EGP - 3 Devices) */}
        <div
          className={`relative p-6 rounded-3xl orange-luxury-card flex flex-col justify-between space-y-6 transition ${
            selectedPlan === 'pro_3' ? 'ring-2 ring-[#FF7900] scale-[1.01]' : ''
          }`}
        >
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber-500 text-stone-950 text-[11px] font-black tracking-wide shadow-sm flex items-center gap-1 whitespace-nowrap">
            <Sparkles className="w-3 h-3" strokeWidth={2.25} />
            <span>{isAr ? '3 هواتف (200 ج.م)' : '3 Phones'}</span>
          </div>

          <div className="space-y-4 pt-1">
            <div className="space-y-1">
              <span className="text-xs font-extrabold text-[#FF7900]">
                {isAr ? 'باقة 3 هواتف' : 'Three Phones Plan'}
              </span>
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                <span>{isAr ? 'باقة العائلة الكبيرة' : 'Pro Large Family'}</span>
                <Crown className="w-4 h-4 text-amber-400" strokeWidth={2.25} />
              </h3>
              <p className="text-xs sm:text-sm text-orange-100/90 leading-relaxed">
                {isAr
                  ? 'ربط وحماية 3 هواتف للأبناء في نفس الوقت مع أولوية دعم كاملة.'
                  : 'Protect 3 child devices simultaneously.'}
              </p>
            </div>

            <div className="space-y-0.5">
              <div className="text-3xl font-black font-mono text-white">
                {price3Devices} <span className="text-xs font-sans text-orange-200">ج.م / شهرياً</span>
              </div>
              <div className="text-xs text-amber-300 font-bold">
                {isAr ? '3 هواتف للأبناء في نفس الوقت' : '3 devices included'}
              </div>
            </div>

            <ul className="space-y-2.5 text-xs sm:text-sm text-orange-50 pt-3 border-t border-[#FF7900]/25">
              <li className="flex items-center gap-2 font-bold text-white">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>ربط حتى 3 هواتف للأبناء</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>رادار GPS مباشر لجميع الأجهزة</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>تحكم متقدم وأوقات الشاشة</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>استشارات غير محدودة د. مريم وأ. سلمى</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedPlan('pro_3');
              const el = document.getElementById('payment-transfer-box');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full min-h-[46px] rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Crown className="w-4 h-4" strokeWidth={2.25} />
            <span>{isAr ? 'اختيار باقة 3 هواتف (200 ج.م)' : 'Select 3-Phones Plan'}</span>
          </button>
        </div>
      </div>

      {/* Pre-Payment WhatsApp Reassurance & Free Trial Guarantee */}
      <div className="p-5 rounded-3xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>جرّبي مجاناً أولاً أو اسألينا قبل الدفع مباشرة</span>
          </div>
          <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
            لديكِ 24 ساعة مجانية كاملة لتجربة ربط هاتف طفلكِ والتأكد من عمل الرادار. ولو عندك أي سؤال قبل الدفع، اضغطي على زر الواتساب المباشر.
          </p>
        </div>
        <a
          href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
            `السلام عليكم، أستفسر عن باقات تطبيق ماميز وتجربة الـ 24 ساعة المجانية قبل الاشتراك`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center gap-2 transition shrink-0 shadow-sm"
        >
          <MessageCircle className="w-4 h-4" />
          <span>تواصل عبر واتساب</span>
        </a>
      </div>

      {/* Payment & Transfer Box (Manual Transfer + Fawry Gateway) */}
      <div
        id="payment-transfer-box"
        className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] shadow-lg space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-[#2E2A27]">
          <div>
            <div className="flex items-center gap-2 text-base font-black text-stone-900 dark:text-stone-50">
              <Wallet className="w-5 h-5 text-emerald-600" />
              <span>طرق الدفع وسداد قيمة الاشتراك (مصر)</span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              الباقة المختارة: <strong className="text-[#1D4ED8] dark:text-[#60A5FA]">{currentPlanName}</strong> بمبلغ{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 font-mono text-sm">{currentPrice} ج.م</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>تفعيل فوري بعد التحويل</span>
            </span>
          </div>
        </div>

        {/* 3 Clear Payment Methods Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Option 1: Vodafone Cash & Wallets */}
          <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-rose-600" />
                <span>فودافون كاش والمحافظ</span>
              </span>
              <span className="text-[10px] text-stone-500">كاش / أورنج / اتصالات / وي</span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] flex items-center justify-between gap-2">
              <span className="font-mono font-black text-sm text-[#1D4ED8] dark:text-[#60A5FA]">
                {vodafoneNumber}
              </span>
              <button
                type="button"
                onClick={() => copyToClipboard(vodafoneNumber, 'vodafone')}
                className="p-1.5 rounded-lg border border-stone-200 dark:border-[#2E2A27] text-stone-600 dark:text-stone-300 hover:text-[#1D4ED8] cursor-pointer transition text-[11px] flex items-center gap-1"
                title="نسخ الرقم"
              >
                {copiedField === 'vodafone' ? <Check className="w-3.5 h-3.5 text-teal-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedField === 'vodafone' ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            </div>
            <a
              href={`tel:*9*7*${vodafoneNumber.replace(/[^0-9]/g, '')}*${currentPrice}%23`}
              className="w-full min-h-[38px] px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs flex items-center justify-center gap-1.5 transition shadow-xs"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>دفع فوري فودافون كاش ({currentPrice} ج.م)</span>
            </a>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
              اضغطي زر الدفع الفوري أو حوّلي مبلغ ({currentPrice} ج.م) لرقم المحفظة أعلاه.
            </p>
          </div>

          {/* Option 2: InstaPay */}
          <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#0F766E]" />
                <span>إنستاباي (InstaPay)</span>
              </span>
              <span className="text-[10px] text-stone-500">تحويل بنكي لحظي</span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] flex items-center justify-between gap-2">
              <span className="font-mono font-black text-xs text-[#0F766E] dark:text-teal-400 truncate">
                {instapayAddress}
              </span>
              <button
                type="button"
                onClick={() => copyToClipboard(instapayAddress, 'instapay')}
                className="p-1.5 rounded-lg border border-stone-200 dark:border-[#2E2A27] text-stone-600 dark:text-stone-300 hover:text-[#0F766E] cursor-pointer transition text-[11px] flex items-center gap-1 shrink-0"
                title="نسخ عنوان إنستاباي"
              >
                {copiedField === 'instapay' ? <Check className="w-3.5 h-3.5 text-teal-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedField === 'instapay' ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
              افتحي تطبيق إنستاباي وأرسلي المبلغ لعنوان الدفع اللحظي (IPA) أو رقم الحساب.
            </p>
          </div>

          {/* Option 3: Fawry & Visa / Master Cards */}
          <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-amber-600" />
                <span>فوري وكروت الفيزا</span>
              </span>
              <span className="text-[10px] text-stone-500">Fawry Pay</span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] flex items-center justify-between gap-2">
              <span className="font-mono font-black text-xs text-amber-700 dark:text-amber-400">
                كود فوري: {fawryCode}
              </span>
              <button
                type="button"
                onClick={() => copyToClipboard(fawryCode, 'fawry')}
                className="p-1.5 rounded-lg border border-stone-200 dark:border-[#2E2A27] text-stone-600 dark:text-stone-300 hover:text-amber-600 cursor-pointer transition text-[11px] flex items-center gap-1 shrink-0"
              >
                {copiedField === 'fawry' ? <Check className="w-3.5 h-3.5 text-teal-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedField === 'fawry' ? 'تم' : 'نسخ'}</span>
              </button>
            </div>

            {appConfig.customStoreUrl ? (
              <a
                href={appConfig.customStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[36px] px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-900 font-black text-xs flex items-center justify-center gap-1.5 transition shadow-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>الدفع المباشر بالفيزا / فوري</span>
              </a>
            ) : (
              <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                ادفعي من أي ماكينة فوري بكود الخدمة، أو حولي بالمحفظة بالأعلى لتفعيل أسرع.
              </p>
            )}
          </div>
        </div>

        {/* Manual Confirmation Form (Send Receipt & Activate) */}
        <form
          onSubmit={handleManualNotificationSubmit}
          className="p-5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-black text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-[#1D4ED8]" />
                <span>تأكيد عملية الدفع وتفعيل الباقة</span>
              </h4>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                بعد السداد بإحدى طرق الدفع أعلاه، سجّلي بيانات التحويل بالزر الأزرق أو أرسلي صورة الإيصال بزر الواتساب الأخضر المنفصل.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
              المبلغ: {currentPrice} ج.م
            </span>
          </div>

          {!user && (
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-blue-900 dark:text-blue-200">
                {isAr
                  ? 'لربط الباقة تلقائياً بحسابكِ ومتابعة طلبكِ: سجّلي الدخول بحساب Google قبل أو بعد الإرسال.'
                  : 'Sign in with Google to link your subscription automatically.'}
              </span>
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                disabled={authLoading}
                className="min-h-[34px] px-3.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-black text-xs cursor-pointer transition disabled:opacity-60"
              >
                {authLoading ? (isAr ? 'جارٍ الدخول...' : 'Wait...') : isAr ? 'دخول سريع بـ Google' : 'Sign in with Google'}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-300 mb-1">
                اسم المشتركة:
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="اسمكِ الكريم"
                className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-300 mb-1">
                البريد الإلكتروني المسجل في التطبيق *:
              </label>
              <input
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="your-email@gmail.com"
                className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] text-xs font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-300 mb-1">
                رقم الهاتف / المحفظة المُحوّل منها:
              </label>
              <input
                type="tel"
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="010xxxxxxx"
                className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-300 mb-1">
                رقم العملية في الإيصال (اختياري):
              </label>
              <input
                type="text"
                value={transferRefNumber}
                onChange={(e) => setTransferRefNumber(e.target.value)}
                placeholder="رقم العملية / المرجع"
                className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] text-xs font-mono"
              />
            </div>
          </div>

          {submitError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {submitSuccess && (
            <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 text-teal-800 dark:text-teal-200 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
              <span>
                تم تسجيل طلب الدفع بنجاح في حسابكِ! يمكنكِ الآن الضغط على زر الواتساب الأخضر لإرسال صورة الإيصال للتفعيل الفوري.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-black text-xs transition flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isSubmitting ? 'جارٍ تسجيل الدفع...' : 'تأكيد وتسجيل الدفع الآن'}
              </span>
            </button>

            <a
              href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                buildSubscriptionWhatsAppMessage({
                  planTitle: currentPlanName,
                  amountEgp: currentPrice,
                  email: senderEmail.trim() || user?.email || '',
                  name: senderName.trim() || 'أم',
                  phone: senderPhone.trim() || 'المحفظة',
                  refNumber: transferRefNumber.trim(),
                })
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-2 transition shadow-md"
            >
              <MessageCircle className="w-4 h-4" />
              <span>إرسال الإيصال عبر واتساب</span>
            </a>

            <span className="text-[11px] text-stone-500 dark:text-stone-400">
              ⚡ يتم مراجعة الدفع وتفعيل الباقة في أقل من 5 دقائق!
            </span>
          </div>
        </form>
      </div>

      {/* Trust & Guarantee Strip — Luxury Dark Orange */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center text-xs pt-4 border-t border-[#FF7900]/25">
        <div className="p-5 rounded-2xl orange-luxury-card space-y-1.5">
          <ShieldCheck className="w-6 h-6 text-[#FF7900] mx-auto" strokeWidth={2.25} />
          <div className="font-black text-white text-sm">أمان وحماية تامة للأطفال</div>
          <p className="text-xs text-orange-100/90">تشفير كامل لكافة بيانات ومواقع الأبناء بالسحابة</p>
        </div>

        <div className="p-5 rounded-2xl orange-luxury-card space-y-1.5">
          <Zap className="w-6 h-6 text-[#FF7900] mx-auto" strokeWidth={2.25} />
          <div className="font-black text-white text-sm">تفعيل فوري ومرن</div>
          <p className="text-xs text-orange-100/90">تفعيل مباشر للمحفظة مع إمكانية الترقية أو الإلغاء</p>
        </div>

        <div className="p-5 rounded-2xl orange-luxury-card space-y-1.5">
          <Building className="w-6 h-6 text-[#FF7900] mx-auto" strokeWidth={2.25} />
          <div className="font-black text-white text-sm">دعم فني مصري مخصص</div>
          <p className="text-xs text-orange-100/90">فريق خدمة عملاء ودعم استشارات متواجد لمساعدتكِ</p>
        </div>
      </div>
      </>
      )}
    </div>
  );
};
