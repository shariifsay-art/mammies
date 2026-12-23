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
  Smartphone,
  Minus,
  Plus,
  Lock,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { Language, Theme } from '../utils/translations';
import { EXTRA_DEVICE_PRICE_EGP, SUBSCRIPTION_PLANS } from '../utils/subscriptionRules';
import { OrderHistory } from './OrderHistory';

interface BillingStatusResponse {
  provider: 'xpay';
  configured: boolean;
  mode: 'unconfigured' | 'sandbox' | 'live';
  autoActivationReady?: boolean;
}

interface MammiesStoreProps {
  language?: Language;
  theme?: Theme;
  onBackToApp?: () => void;
  onOpenRadar?: () => void;
}

export const MammiesStore: React.FC<MammiesStoreProps> = ({
  language = 'ar',
  theme = 'light',
  onBackToApp,
  onOpenRadar,
}) => {
  const { user, appConfig, openAuthModal } = useFirebase();
  const isAr = language === 'ar';
  const isDark = theme === 'dark';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [activeView, setActiveView] = useState<'plans' | 'orders'>('plans');
  const [deviceCount, setDeviceCount] = useState<number>(2);
  const [billingStatus, setBillingStatus] = useState<BillingStatusResponse>({
    provider: 'xpay',
    configured: false,
    mode: 'unconfigured',
  });

  useEffect(() => {
    let active = true;
    fetch('/api/billing/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.configured === 'boolean') {
          setBillingStatus(data as BillingStatusResponse);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const calcPriceEgp =
    deviceCount <= 1
      ? SUBSCRIPTION_PLANS.pro_1.priceEgp
      : deviceCount === 2
      ? SUBSCRIPTION_PLANS.pro_2.priceEgp
      : SUBSCRIPTION_PLANS.pro_3.priceEgp + (deviceCount - 3) * EXTRA_DEVICE_PRICE_EGP;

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

  const plannedTiers = [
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
            <span>{isAr ? 'النسخة المجانية والباقات' : 'Plans'}</span>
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
          {/* Honest Free Marketing Version Notice */}
          <div className="rounded-3xl orange-luxury-card border border-[#FF7900]/45 p-6 sm:p-8 space-y-4 text-start">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-[#FF7900]">
              <Info className="w-5 h-5 shrink-0" />
              <span>
                {isAr
                  ? 'تنبيه مهم بخصوص الاشتراك والدفع'
                  : 'Important Notice About Subscription & Payments'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white leading-snug">
              {isAr
                ? 'النسخة الحالية من ماميز مجانية للتجربة والتسويق'
                : 'Current Mammies Version Is Free for Trial & Marketing'}
            </h1>

            <p className="text-sm sm:text-base text-neutral-200 leading-relaxed max-w-3xl">
              {isAr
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
                <span>{user ? (isAr ? 'افتحي رادار الأسرة مجاناً' : 'Open Family Radar Free') : isAr ? 'ابدئي مجاناً' : 'Start Free'}</span>
              </button>

              <a
                href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                  'السلام عليكم، أستفسر عن النسخة المجانية الحالية في تطبيق ماميز'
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

          {/* Planned Future Pricing (Informational Only — Purchasing Disabled) */}
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="text-xs sm:text-sm font-black text-[#FF7900]">
                {isAr ? 'أسعار مقترحة للخطة المستقبلية (غير متاحة للشراء حالياً)' : 'Planned Future Pricing (Not Available for Purchase Yet)'}
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#111114] dark:text-white">
                {isAr ? 'هيكل الباقات المخطط تفعيله لاحقاً عند إتاحة الدفع الإلكتروني' : 'Future Packages Planned After Payment Activation'}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {isAr
                  ? 'الأسعار التالية للعرض التوضيحي للخطة المستقبلية فقط، ولا يوجد دفع أو اشتراك مدفوع مفعّل الآن.'
                  : 'The following tiers are informational only for future release; online purchasing is not currently active.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {plannedTiers.map((tier) => (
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
                        {isAr ? 'ج.م / شهرياً (مستقبلاً)' : 'EGP / month (planned)'}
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

                  <div className="min-h-[44px] px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-white/10 border border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-neutral-200 text-xs font-black flex items-center justify-center text-center">
                    {isAr ? 'غير متاح للشراء حالياً — النسخة مجانية للتجربة' : 'Not purchasable yet — Free Trial Active'}
                  </div>
                </div>
              ))}
            </div>

            {/* Interactive Family Device Pricing Calculator */}
            <div className="p-5 sm:p-6 rounded-3xl orange-surface-card border border-[#FF7900]/35 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-black text-[#FF7900]">
                    {isAr ? 'حاسبة باقة العائلة (للخطة المستقبلية)' : 'Family Device Plan Calculator (Planned)'}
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

                <div className="flex items-center gap-3 shrink-0">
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
                      {isAr ? 'ج.م / شهرياً (مخطط)' : 'EGP / mo (planned)'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-0.5">
                  <div className="font-black text-[#111114] dark:text-white flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#FF7900]" />
                    <span>{isAr ? 'الدفع التلقائي عبر XPay' : 'XPay Auto-Activation'}</span>
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400">
                    {billingStatus.configured
                      ? isAr
                        ? `وضع الربط: ${billingStatus.mode === 'live' ? 'مباشر' : 'تجريبي (Sandbox)'}`
                        : `Connected (${billingStatus.mode})`
                      : isAr
                      ? 'جاهز برمجياً — بانتظار مفاتيح التفعيل من منصة XPay'
                      : 'Ready — awaiting XPay merchant credentials'}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-0.5">
                  <div className="font-black text-[#111114] dark:text-white flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-[#FF7900]" />
                    <span>{isAr ? 'متجر هواوي (AppGallery)' : 'Huawei AppGallery IAP'}</span>
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400">
                    {isAr ? 'مُعرّفات الباقات جاهزة لنسخة الأندرويد الموقّعة' : 'Product SKUs prepared for signed APK'}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-0.5">
                  <div className="font-black text-[#111114] dark:text-white flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-[#FF7900]" />
                    <span>{isAr ? 'متجر سامسونج (Galaxy Store)' : 'Samsung Galaxy Store IAP'}</span>
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400">
                    {isAr ? 'يتفعّل بعد ترقية الحساب لبائع تجاري ورفع الـ APK' : 'Activates after Commercial Seller approval'}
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
                  ? 'تواصلي معنا مباشرة عبر واتساب لأي سؤال عن خطوات الربط أو إرسال ملاحظاتك على النسخة التجريبية.'
                  : 'Message us on WhatsApp anytime for onboarding help or feedback on the trial version.'}
              </p>
            </div>

            <a
              href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                'السلام عليكم، أجرب النسخة المجانية من تطبيق ماميز وأحتاج مساعدة'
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
