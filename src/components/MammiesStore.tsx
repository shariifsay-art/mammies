import React, { useEffect, useState } from 'react';
import {
  Crown,
  Check,
  ShieldCheck,
  MessageCircle,
  Sparkles,
  Clock,
  ArrowRight,
  ArrowLeft,
  Info,
  Minus,
  Plus,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { rememberCheckoutSessionId, useFirebase } from '../contexts/FirebaseContext';
import { Language, Theme } from '../utils/translations';
import { EXTRA_DEVICE_PRICE_EGP, SUBSCRIPTION_PLANS } from '../utils/subscriptionRules';
import { OrderHistory } from './OrderHistory';

interface MammiesStoreProps {
  language?: Language;
  theme?: Theme;
  onBackToApp?: () => void;
  onOpenRadar?: () => void;
}

type PaidPlanKey = 'pro_1' | 'pro_2' | 'pro_3';

export const MammiesStore: React.FC<MammiesStoreProps> = ({
  language = 'ar',
  theme = 'light',
  onBackToApp,
  onOpenRadar,
}) => {
  const { user, userProfile, verifiedEntitlement, refreshBillingEntitlement, appConfig, openAuthModal } = useFirebase();
  const isAr = language === 'ar';
  const isDark = theme === 'dark';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [activeView, setActiveView] = useState<'plans' | 'orders'>('plans');
  const [deviceCount, setDeviceCount] = useState<number>(2);
  const [paymentsLive, setPaymentsLive] = useState<boolean>(false);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState<boolean>(false);
  const [verifyingPayment, setVerifyingPayment] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') === 'success') {
      setPaymentSuccess(true);
    }

    fetch('/api/billing/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setPaymentsLive(Boolean(data.autoActivationReady));
      })
      .catch(() => {
        if (active) setPaymentsLive(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    const paymentParam = params.get('payment');
    const sessionId = params.get('session_id')?.trim();
    if (paymentParam !== 'success' && !sessionId) return;

    let active = true;
    setVerifyingPayment(true);
    if (sessionId) rememberCheckoutSessionId(user.uid, sessionId);

    void refreshBillingEntitlement(sessionId ? [sessionId] : [])
      .finally(() => {
        if (active) setVerifyingPayment(false);
      });

    return () => {
      active = false;
    };
  }, [user, refreshBillingEntitlement]);

  const calcPriceEgp =
    deviceCount <= 1
      ? SUBSCRIPTION_PLANS.pro_1.priceEgp
      : deviceCount === 2
      ? SUBSCRIPTION_PLANS.pro_2.priceEgp
      : SUBSCRIPTION_PLANS.pro_3.priceEgp + (deviceCount - 3) * EXTRA_DEVICE_PRICE_EGP;

  const calcPlanId: PaidPlanKey =
    deviceCount <= 1 ? 'pro_1' : deviceCount === 2 ? 'pro_2' : 'pro_3';
  const calcExtraDevices = deviceCount > 3 ? deviceCount - 3 : 0;

  const calcPlanLabelAr =
    deviceCount <= 1
      ? 'باقة هاتف الأم + هاتف الابن'
      : deviceCount === 2
      ? 'باقة هاتف الأم + هاتفين للأبناء'
      : deviceCount === 3
      ? 'باقة هاتف الأم + 3 هواتف للأبناء'
      : `باقة 3 هواتف + ${deviceCount - 3} ${deviceCount - 3 === 1 ? 'هاتف إضافي' : 'هواتف إضافية'}`;

  const rawWhatsapp = appConfig.customerServiceWhatsapp || '201220711637';
  const digitsWhatsapp = rawWhatsapp.replace(/[^0-9]/g, '');
  const cleanWhatsapp =
    digitsWhatsapp.startsWith('01') && digitsWhatsapp.length === 11
      ? `2${digitsWhatsapp}`
      : digitsWhatsapp || '201220711637';

  const plannedTiers: Array<{
    id: PaidPlanKey;
    titleAr: string;
    titleEn: string;
    priceEgp: number;
    devicesAr: string;
    devicesEn: string;
    highlighted?: boolean;
    featuresAr: string[];
    featuresEn: string[];
  }> = [
    {
      id: 'pro_1',
      titleAr: 'هاتف الأم + هاتف الابن',
      titleEn: 'Mom + 1 Child Phone',
      priceEgp: 99,
      devicesAr: 'هاتف الأم + هاتف طفل واحد',
      devicesEn: 'Mom + 1 child device',
      featuresAr: [
        'ربط هاتف ابن واحد بحساب الأم',
        'متابعة الموقع عند تفعيل إذن GPS',
        'تنظيم وقت الشاشة وتنبيه الطوارئ SOS',
        'أجندة الأسرة، الطبيبة الذكية، ويوميات الرضيع',
      ],
      featuresEn: [
        'Link 1 child device to parent account',
        'GPS location with device permission',
        'Screen time controls & SOS alerts',
        'Family Agenda, Smart Clinic & Baby Tracker',
      ],
    },
    {
      id: 'pro_2',
      titleAr: 'هاتف الأم + هاتفين للأبناء',
      titleEn: 'Mom + 2 Child Phones',
      priceEgp: 150,
      devicesAr: 'هاتف الأم + هاتفان للأبناء',
      devicesEn: 'Mom + 2 child devices',
      highlighted: true,
      featuresAr: [
        'ربط هاتفين للأبناء بحساب الأم',
        'إدارة مستقلة لوقت الشاشة لكل طفل',
        'تقييد التطبيقات ومتابعة البطارية',
        'كل أدوات الأسرة والتربية وأجندة العائلة',
      ],
      featuresEn: [
        'Link 2 child devices simultaneously',
        'Separate screen time per child',
        'App controls & battery status',
        'All family tools & Family Agenda',
      ],
    },
    {
      id: 'pro_3',
      titleAr: 'هاتف الأم + 3 هواتف للأبناء',
      titleEn: 'Mom + 3 Child Phones',
      priceEgp: 200,
      devicesAr: 'هاتف الأم + 3 هواتف للأبناء',
      devicesEn: 'Mom + 3 child devices',
      featuresAr: [
        'ربط 3 هواتف للأبناء بحساب الأم',
        'إضافة أي هاتف إضافي مقابل +50 ج.م',
        'متابعة كاملة للأبناء والمناطق الآمنة',
        'كل خدمات الأسرة والرضيع والاستشارات',
      ],
      featuresEn: [
        'Link 3 child devices simultaneously',
        'Each extra phone +50 EGP/month',
        'Full family monitoring & safe zones',
        'All family, baby, and clinic tools',
      ],
    },
  ];

  const handleStartFree = () => {
    if (!user) {
      openAuthModal();
      return;
    }
    if (onOpenRadar) {
      onOpenRadar();
      return;
    }
    onBackToApp?.();
  };

  const handleSubscribe = async (planId: PaidPlanKey, extraDevices = 0, keyLabel?: string) => {
    setCheckoutError(null);
    if (!user) {
      openAuthModal();
      return;
    }

    const btnKey = keyLabel || `${planId}_${extraDevices}`;
    setCheckoutLoading(btnKey);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/billing/xpay-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ planId, extraDevices }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.checkoutUrl) {
        setCheckoutError(
          data?.message ||
            (isAr
              ? 'تعذّر فتح صفحة الدفع حالياً. حاولي مرة أخرى بعد لحظات.'
              : 'Could not open checkout right now. Please try again shortly.')
        );
        return;
      }
      if (data.sessionId) {
        const cleanSessionId = String(data.sessionId).trim();
        rememberCheckoutSessionId(user.uid, cleanSessionId);

        // Store session ID under the user's own pending request for cross-device auto-verification
        const safeDocId = `xpay_${cleanSessionId.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 100)}`;
        const planSpec = plannedTiers.find((t) => t.id === planId);
        const planTitle = planSpec
          ? extraDevices > 0
            ? `${planSpec.titleAr} (+${extraDevices} جهاز إضافي)`
            : planSpec.titleAr
          : planId;
        const expectedAmount = Number(data.amountEgp) || (planSpec?.priceEgp || 0) + extraDevices * EXTRA_DEVICE_PRICE_EGP;

        await setDoc(doc(db, 'subscription_requests', safeDocId), {
          uid: user.uid,
          name: (userProfile?.displayName || user.displayName || 'مشتركة ماميز').slice(0, 120),
          email: (user.email || userProfile?.email || 'member@mamez.app').slice(0, 200),
          phone: '',
          plan: planId,
          planTitle: planTitle.slice(0, 100),
          amountEgp: expectedAmount,
          transferRefNumber: cleanSessionId.slice(0, 120),
          status: 'pending',
          createdAt: serverTimestamp(),
        }).catch(() => undefined);
      }

      window.location.href = data.checkoutUrl;
    } catch {
      setCheckoutError(
        isAr
          ? 'حدث خطأ في الاتصال بالإنترنت. حاولي مرة أخرى.'
          : 'Network error. Please try again.'
      );
    } finally {
      setCheckoutLoading(null);
    }
  };

  return (
    <div
      className={`min-h-screen py-6 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-8 ${
        isDark ? 'text-neutral-100' : 'text-[#111114]'
      }`}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-white/10">
        {onBackToApp && (
          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[44px] px-4 rounded-xl orange-surface-card hover:border-[#FF7900] text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer"
          >
            <BackIcon className="w-4 h-4 text-[#FF7900]" />
            <span>{isAr ? 'العودة للرئيسية' : 'Back to Home'}</span>
          </button>
        )}

        <div className="p-1 rounded-2xl bg-neutral-200/80 dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 inline-flex items-center gap-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveView('plans')}
            className={`min-h-[40px] px-3.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
              activeView === 'plans'
                ? 'bg-[#FF7900] text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111114] dark:hover:text-white'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>{isAr ? 'الباقات والاشتراك' : 'Plans'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('orders')}
            className={`min-h-[40px] px-3.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
              activeView === 'orders'
                ? 'bg-[#111114] dark:bg-[#FF7900] text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111114] dark:hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isAr ? 'سجل الطلبات' : 'Order History'}</span>
          </button>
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
          {paymentSuccess && (
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/60 flex items-start gap-3 text-emerald-900 dark:text-emerald-100">
              {verifyingPayment ? (
                <Loader2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-xs sm:text-sm">
                <div className="font-black">
                  {verifiedEntitlement
                    ? isAr
                      ? 'تم تفعيل باقتكِ بنجاح!'
                      : 'Your plan is now active!'
                    : isAr
                    ? 'تم استلام عملية الدفع بنجاح'
                    : 'Payment received successfully'}
                </div>
                <p className="text-emerald-800 dark:text-emerald-200 leading-relaxed">
                  {verifiedEntitlement
                    ? isAr
                      ? `أصبح حسابكِ مفعّلاً تلقائياً بحد أقصى ${verifiedEntitlement.devicesLimit} أجهزة. يمكنكِ البدء الآن من رادار الأسرة.`
                      : `Your account is automatically active with up to ${verifiedEntitlement.devicesLimit} devices.`
                    : isAr
                    ? 'جارٍ التحقق من العملية وتفعيل باقتكِ تلقائياً خلال ثوانٍ...'
                    : 'Verifying your payment and activating your plan automatically within seconds...'}
                </p>
              </div>
            </div>
          )}

          {checkoutError && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700/60 flex items-start gap-2.5 text-rose-900 dark:text-rose-100 text-xs sm:text-sm font-bold">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <span>{checkoutError}</span>
            </div>
          )}

          {/* Hero Banner — Adapts cleanly when live payments are enabled */}
          <div className="rounded-3xl orange-luxury-card border border-[#FF7900]/45 p-6 sm:p-8 space-y-4 text-start">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-[#FF7900]">
              <Info className="w-5 h-5 shrink-0" />
              <span>
                {paymentsLive
                  ? isAr
                    ? 'دفع إلكتروني آمن وتفعيل تلقائي فوري'
                    : 'Secure Online Payment & Instant Activation'
                  : isAr
                  ? 'تنبيه مهم بخصوص الاشتراك والدفع'
                  : 'Important Notice About Subscription & Payments'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white leading-snug">
              {paymentsLive
                ? isAr
                  ? 'اختاري الباقة المناسبة لعائلتكِ وفعّلي حسابكِ فوراً'
                  : 'Choose Your Family Plan & Activate Instantly'
                : isAr
                ? 'النسخة الحالية من ماميز مجانية للتجربة والتسويق'
                : 'Current Mammies Version Is Free for Trial & Marketing'}
            </h1>

            <p className="text-sm sm:text-base text-neutral-200 leading-relaxed max-w-3xl">
              {paymentsLive
                ? isAr
                  ? 'الدفع يتم عبر صفحة دفع آمنة ومعتمدة. بمجرد إتمام العملية، يتم تفعيل باقتكِ تلقائياً على حسابكِ في الموقع والتطبيق بدون انتظار.'
                  : 'Payments are processed via a secure checkout page. Once completed, your plan activates automatically across web and mobile.'
                : isAr
                ? 'لا توجد أي بوابة دفع إلكترونية مفعّلة حالياً، وشراء الباقات المدفوعة غير متاح في الوقت الحالي. يمكنكِ إنشاء حساب والبدء مجاناً لتجربة الأدوات المتوفرة بدون إدخال أي بطاقة بنكية أو تحويل مالي.'
                : 'There is no active online payment gateway right now, and paid package purchasing is currently unavailable. You can register and use the current version for free without any payment or card.'}
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleStartFree}
                className="min-h-[48px] px-6 rounded-2xl orange-luxury-accent hover:opacity-95 text-white font-black text-sm sm:text-base transition flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{user ? (isAr ? 'افتحي رادار الأسرة' : 'Open Family Radar') : isAr ? 'ابدئي مجاناً' : 'Start Free'}</span>
              </button>

              <a
                href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                  'السلام عليكم، أستفسر عن باقات الاشتراك في تطبيق ماميز'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition"
              >
                <MessageCircle className="w-4 h-4 text-[#FF7900]" />
                <span>{isAr ? 'تواصل عبر واتساب' : 'WhatsApp Support'}</span>
              </a>
            </div>
          </div>

          {/* Pricing Plans */}
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-black text-[#FF7900]">
                {paymentsLive
                  ? isAr
                    ? 'باقات ماميز الشهرية'
                    : 'Mammies Monthly Plans'
                  : isAr
                  ? 'أسعار مقترحة للخطة المستقبلية (غير متاحة للشراء حالياً)'
                  : 'Planned Future Pricing (Not Available for Purchase Yet)'}
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#111114] dark:text-white">
                {paymentsLive
                  ? isAr
                    ? 'باقات واضحة حسب عدد هواتف الأبناء'
                    : 'Clear Plans by Number of Child Phones'
                  : isAr
                  ? 'هيكل الباقات المخطط تفعيله لاحقاً عند إتاحة الدفع الإلكتروني'
                  : 'Future Packages Planned After Payment Activation'}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {paymentsLive
                  ? isAr
                    ? 'اختاري الباقة المناسبة وسيتم تحويلكِ لصفحة الدفع الآمنة والتفعيل التلقائي الفوري لحسابكِ.'
                    : 'Select your plan to proceed to secure checkout and instant automatic activation.'
                  : isAr
                  ? 'الأسعار التالية للعرض التوضيحي للخطة المستقبلية فقط، ولا يوجد دفع أو اشتراك مدفوع مفعّل الآن.'
                  : 'The following tiers are informational only for future release; online purchasing is not currently active.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {plannedTiers.map((tier) => {
                const isBusy = checkoutLoading === `${tier.id}_0`;
                return (
                  <div
                    key={tier.id}
                    className={`p-6 rounded-3xl flex flex-col justify-between space-y-5 border ${
                      tier.highlighted
                        ? 'bg-[#FFF7F0] dark:bg-[#18181B] border-[#FF7900] shadow-sm'
                        : 'bg-white dark:bg-[#18181B] border-neutral-200 dark:border-white/10'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <span className="text-xs font-black text-[#FF7900]">
                          {isAr ? tier.devicesAr : tier.devicesEn}
                        </span>
                        <h3 className="text-lg sm:text-xl font-black text-[#111114] dark:text-white">
                          {isAr ? tier.titleAr : tier.titleEn}
                        </h3>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black font-mono text-[#111114] dark:text-white tabular-nums">
                          {tier.priceEgp}
                        </span>
                        <span className="text-xs font-black text-[#FF7900]">
                          {paymentsLive
                            ? isAr
                              ? 'ج.م / شهرياً'
                              : 'EGP / month'
                            : isAr
                            ? 'ج.م / شهرياً (مستقبلاً)'
                            : 'EGP / month (planned)'}
                        </span>
                      </div>

                      <ul className="space-y-2.5 text-xs sm:text-sm text-neutral-700 dark:text-neutral-200 pt-3 border-t border-neutral-200 dark:border-white/10">
                        {(isAr ? tier.featuresAr : tier.featuresEn).map((feature) => (
                          <li key={feature} className="flex items-start gap-2">
                            <Check className="w-4 h-4 text-[#FF7900] shrink-0 mt-0.5" strokeWidth={2.25} />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {paymentsLive ? (
                      <button
                        type="button"
                        disabled={Boolean(checkoutLoading)}
                        onClick={() => handleSubscribe(tier.id, 0, `${tier.id}_0`)}
                        className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#FF7900] hover:bg-[#e66d00] disabled:opacity-60 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                      >
                        {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>
                          {isBusy
                            ? isAr
                              ? 'جارٍ فتح الدفع...'
                              : 'Opening checkout...'
                            : isAr
                            ? `اشتركي وادفعي الآن (${tier.priceEgp} ج.م)`
                            : `Subscribe Now (${tier.priceEgp} EGP)`}
                        </span>
                      </button>
                    ) : (
                      <div className="min-h-[44px] px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-white/10 border border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-neutral-200 text-xs font-black flex items-center justify-center text-center">
                        {isAr ? 'غير متاح للشراء حالياً — النسخة مجانية للتجربة' : 'Not purchasable yet — Free Trial Active'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Interactive Family Device Pricing Calculator */}
            <div className="p-5 sm:p-6 rounded-3xl orange-surface-card border border-[#FF7900]/35 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-black text-[#FF7900]">
                    {paymentsLive
                      ? isAr
                        ? 'حاسبة باقة العائلة'
                        : 'Family Device Plan Calculator'
                      : isAr
                      ? 'حاسبة باقة العائلة (للخطة المستقبلية)'
                      : 'Family Device Plan Calculator (Planned)'}
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-[#111114] dark:text-white">
                    {isAr ? 'كم هاتف للأبناء تحتاجين ربطه؟' : 'How many child phones do you want to link?'}
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300">
                    {isAr
                      ? `${calcPlanLabelAr} · (+${EXTRA_DEVICE_PRICE_EGP} ج.م لأي هاتف إضافي فوق 3 هواتف)`
                      : `${deviceCount} child phone(s) · (+${EXTRA_DEVICE_PRICE_EGP} EGP per extra device above 3)`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="inline-flex items-center gap-2 p-1.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setDeviceCount((n) => Math.max(1, n - 1))}
                      aria-label={isAr ? 'تقليل عدد الهواتف' : 'Decrease devices'}
                      className="min-w-[40px] min-h-[40px] rounded-xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 flex items-center justify-center hover:border-[#FF7900] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="min-w-[36px] text-center font-mono font-black text-base tabular-nums">
                      {deviceCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeviceCount((n) => Math.min(8, n + 1))}
                      aria-label={isAr ? 'زيادة عدد الهواتف' : 'Increase devices'}
                      className="min-w-[40px] min-h-[40px] rounded-xl bg-[#FF7900] text-white flex items-center justify-center hover:bg-[#e66d00] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="text-start min-w-[96px]">
                    <div className="text-2xl font-black font-mono text-[#FF7900] tabular-nums leading-none">
                      {calcPriceEgp}
                    </div>
                    <div className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400 mt-1">
                      {paymentsLive
                        ? isAr
                          ? 'ج.م / شهرياً'
                          : 'EGP / mo'
                        : isAr
                        ? 'ج.م / شهرياً (مخطط)'
                        : 'EGP / mo (planned)'}
                    </div>
                  </div>

                  {paymentsLive && (
                    <button
                      type="button"
                      disabled={Boolean(checkoutLoading)}
                      onClick={() => handleSubscribe(calcPlanId, calcExtraDevices, 'calc')}
                      className="min-h-[44px] px-5 rounded-xl bg-[#111114] dark:bg-[#FF7900] hover:bg-[#FF7900] dark:hover:bg-[#e66d00] disabled:opacity-60 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      {checkoutLoading === 'calc' && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{isAr ? 'متابعة الدفع' : 'Checkout'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-0.5">
                  <div className="font-black text-[#111114] dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF7900]" />
                    <span>
                      {paymentsLive
                        ? isAr
                          ? 'تفعيل فوري بعد الدفع'
                          : 'Instant Activation'
                        : isAr
                        ? 'مجانية بالكامل حالياً'
                        : 'Free Right Now'}
                    </span>
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400">
                    {paymentsLive
                      ? isAr
                        ? 'يتفعّل حسابكِ تلقائياً فور تأكيد العملية'
                        : 'Your account unlocks automatically after confirmation'
                      : isAr
                      ? 'لا يُطلب منكِ إدخال أي بطاقة بنكية أو دفع أي رسوم الآن'
                      : 'No card or payment is required during the free period'}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-0.5">
                  <div className="font-black text-[#111114] dark:text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#FF7900]" />
                    <span>{isAr ? 'خصوصية وأمان الأسرة' : 'Family Privacy First'}</span>
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400">
                    {isAr
                      ? 'بيانات عائلتكِ محمية ويمكنكِ طلب حذف حسابكِ في أي وقت'
                      : 'Your family data is protected and deletable anytime'}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-0.5">
                  <div className="font-black text-[#111114] dark:text-white flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-[#FF7900]" />
                    <span>{isAr ? 'وضوح تام في الأسعار' : 'Transparent Pricing'}</span>
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400">
                    {isAr
                      ? 'لا يوجد أي تجديد تلقائي أو خصم خفي دون موافقتكِ'
                      : 'No auto-charges or hidden fees without your consent'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Honest Support Strip */}
          <div className="p-5 rounded-3xl orange-surface-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm sm:text-base font-black text-[#111114] dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#FF7900] shrink-0" />
                <span>{isAr ? 'محتاجة مساعدة في التسجيل أو ربط الهاتف؟' : 'Need help signing up or linking a phone?'}</span>
              </div>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {isAr
                  ? 'تواصلي معنا مباشرة عبر واتساب لأي سؤال عن خطوات الربط أو الباقات المتاحة.'
                  : 'Message us on WhatsApp anytime for onboarding help or plan questions.'}
              </p>
            </div>

            <a
              href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                'السلام عليكم، أحتاج مساعدة في تطبيق ماميز'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group min-h-[44px] px-5 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#FF7900] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition shrink-0"
            >
              <MessageCircle className="w-4 h-4 text-[#FF7900] group-hover:text-white transition-colors" />
              <span>{isAr ? 'واتساب خدمة العملاء' : 'WhatsApp Support'}</span>
            </a>
          </div>
        </>
      )}
    </div>
  );
};
