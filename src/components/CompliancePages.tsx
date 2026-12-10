import React from 'react';
import {
  MapPin,
  Mail,
  Phone,
  Tag,
  RefreshCw,
  FileText,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
} from 'lucide-react';
import { Language } from '../utils/translations';
import { useFirebase } from '../contexts/FirebaseContext';
import { SUBSCRIPTION_PLANS } from '../utils/subscriptionRules';
import type { CompliancePageId } from '../utils/complianceRoute';

interface CompliancePagesProps {
  page: CompliancePageId;
  language: Language;
  onSelectPage: (page: CompliancePageId) => void;
  onBackHome: () => void;
  onOpenStore: () => void;
}

export const EGYPT_BUSINESS_INFO = {
  brandNameAr: 'تطبيق ومنصة ماميز (Mammies) للخدمات الرقمية ورعاية الأسرة',
  brandNameEn: 'Mammies Digital Family Care & Parental Management Platform',
  addressAr: 'جمهورية مصر العربية — القاهرة، مدينة نصر، الحي العاشر، شارع مصطفى النحاس',
  addressEn: 'Mustafa El-Nahas St., 10th District, Nasr City, Cairo, Egypt',
  emailPrimary: 'support@mammies.app',
  emailSecondary: 'shariifsay@gmail.com',
  phoneDisplay: '01220711637 (+20 122 071 1637)',
  workingHoursAr: 'يومياً من 10:00 صباحاً حتى 10:00 مساءً بتوقيت القاهرة',
  workingHoursEn: 'Daily from 10:00 AM to 10:00 PM (Cairo Time)',
};

export const CompliancePages: React.FC<CompliancePagesProps> = ({
  page,
  language,
  onSelectPage,
  onBackHome,
  onOpenStore,
}) => {
  const { appConfig } = useFirebase();
  const isAr = language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const p1Price = appConfig.plan1DevicePriceEgp || SUBSCRIPTION_PLANS.pro_1.priceEgp;
  const p2Price = appConfig.plan2DevicesPriceEgp || SUBSCRIPTION_PLANS.pro_2.priceEgp;
  const p3Price = appConfig.plan3DevicesPriceEgp || SUBSCRIPTION_PLANS.pro_3.priceEgp;

  const supportEmail =
    appConfig.supportContact && appConfig.supportContact.includes('@')
      ? appConfig.supportContact
      : EGYPT_BUSINESS_INFO.emailPrimary;
  const supportPhone = appConfig.customerServicePhone || '01220711637';

  const navTabs: Array<{ id: CompliancePageId; href: string; labelAr: string; labelEn: string }> = [
    { id: 'contact', href: '/contact', labelAr: 'العنوان والتواصل في مصر', labelEn: 'Contact & Egypt Address' },
    { id: 'pricing', href: '/pricing', labelAr: 'الباقات والأسعار', labelEn: 'Pricing & Plans' },
    { id: 'refund', href: '/refund', labelAr: 'الاستبدال والاسترجاع', labelEn: 'Refund & Exchange' },
    { id: 'terms', href: '/terms', labelAr: 'الشروط والأحكام والخصوصية', labelEn: 'Terms & Privacy' },
  ];

  const isTermsOrPrivacy = page === 'terms' || page === 'privacy';

  return (
    <div
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[42px] px-4 py-2 rounded-xl orange-luxury-card text-white text-xs sm:text-sm font-black flex items-center gap-2 cursor-pointer transition hover:brightness-110"
        >
          <BackIcon className="w-4 h-4 text-[#FF7900]" />
          <span>{isAr ? 'العودة إلى الرئيسية' : 'Back to Home'}</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-black text-[#FF7900]">
          <ShieldCheck className="w-4 h-4" />
          <span>{EGYPT_BUSINESS_INFO.brandNameAr}</span>
        </div>
      </div>

      {/* Navigation Tabs across all 4 Compliance Pages */}
      <nav
        aria-label={isAr ? 'الصفحات الرسمية والقانونية' : 'Official Compliance Pages'}
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
      >
        {navTabs.map((t) => {
          const active = page === t.id || (t.id === 'terms' && page === 'privacy');
          return (
            <a
              key={t.id}
              href={t.href}
              onClick={(e) => {
                e.preventDefault();
                onSelectPage(t.id);
              }}
              className={`min-h-[44px] px-3 py-2.5 rounded-2xl text-xs font-black text-center flex items-center justify-center border transition ${
                active
                  ? 'bg-[#FF7900] text-white border-[#FF7900] shadow-sm'
                  : 'bg-white dark:bg-[#18181B] text-[#111114] dark:text-neutral-200 border-neutral-200 dark:border-white/10 hover:border-[#FF7900]'
              }`}
            >
              {isAr ? t.labelAr : t.labelEn}
            </a>
          );
        })}
      </nav>

      {/* PAGE 1: CONTACT & EGYPT ADDRESS (/contact) */}
      {page === 'contact' && (
        <section className="rounded-3xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="space-y-2 border-b border-neutral-200 dark:border-white/10 pb-4">
            <div className="inline-flex items-center gap-2 text-xs font-black text-[#FF7900]">
              <MapPin className="w-4 h-4" />
              <span>{isAr ? 'بيانات التواصل والمقر في جمهورية مصر العربية' : 'Contact & Business Address in Egypt'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#111114] dark:text-white">
              {isAr ? 'تواصل معنا — ماميز (Mammies Egypt)' : 'Contact Us — Mammies Egypt'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'منصة وتطبيق ماميز لتقديم خدمات رقمية واشتراكات شهرية لمتابعة ورعاية الأسرة وحماية هواتف الأبناء في مصر والوطن العربي.'
                : 'Mammies provides monthly digital SaaS subscriptions for family care, parenting support, and child device safety in Egypt.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-black text-[#FF7900]">
                <MapPin className="w-4 h-4" />
                <span>{isAr ? 'العنوان في مصر' : 'Address in Egypt'}</span>
              </div>
              <p className="text-sm font-bold text-[#111114] dark:text-white leading-relaxed">
                {EGYPT_BUSINESS_INFO.addressAr}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400" dir="ltr">
                {EGYPT_BUSINESS_INFO.addressEn}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-black text-[#FF7900]">
                <Mail className="w-4 h-4" />
                <span>{isAr ? 'البريد الإلكتروني الرسمي للدعم والشكاوى' : 'Official Support Email'}</span>
              </div>
              <p className="text-sm font-bold text-[#111114] dark:text-white" dir="ltr">
                <a href={`mailto:${supportEmail}`} className="hover:text-[#FF7900] underline">
                  {supportEmail}
                </a>
              </p>
              <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-300" dir="ltr">
                <a href={`mailto:${EGYPT_BUSINESS_INFO.emailSecondary}`} className="hover:text-[#FF7900]">
                  {EGYPT_BUSINESS_INFO.emailSecondary}
                </a>
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-black text-[#FF7900]">
                <Phone className="w-4 h-4" />
                <span>{isAr ? 'رقم الهاتف وخدمة العملاء (واتساب واتصال)' : 'Phone & WhatsApp Support'}</span>
              </div>
              <p className="text-sm font-bold text-[#111114] dark:text-white" dir="ltr">
                {supportPhone} (+20 {supportPhone.replace(/^0/, '')})
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-black text-[#FF7900]">
                <Clock className="w-4 h-4" />
                <span>{isAr ? 'مواعيد خدمة العملاء' : 'Support Hours'}</span>
              </div>
              <p className="text-sm font-bold text-[#111114] dark:text-white">
                {isAr ? EGYPT_BUSINESS_INFO.workingHoursAr : EGYPT_BUSINESS_INFO.workingHoursEn}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* PAGE 2: PRICING & PLANS (/pricing) */}
      {page === 'pricing' && (
        <section className="rounded-3xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="space-y-2 border-b border-neutral-200 dark:border-white/10 pb-4">
            <div className="inline-flex items-center gap-2 text-xs font-black text-[#FF7900]">
              <Tag className="w-4 h-4" />
              <span>{isAr ? 'باقات الاشتراك والأسعار بالجنيه المصري (EGP)' : 'Subscription Plans & Prices (EGP)'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#111114] dark:text-white">
              {isAr ? 'أسعار باقات تطبيق ماميز (Mammies)' : 'Mammies Official Pricing & Packages'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'تشمل جميع الباقات اشتراكاً رقمياً شهرياً في خدمات رادار الأسرة، التحكم الأبوي في هواتف الأبناء، قفل الشاشة والتطبيقات، الاستغاثة الفورية SOS، واستشارات الأم والطفل.'
                : 'Monthly digital SaaS plans for Family Radar, Child Phone Parental Control, App Blocking, Screen Time Lock, SOS alerts, and Parenting Clinic.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                titleAr: 'باقة هاتف طفل واحد',
                titleEn: 'Single Child Phone Plan',
                price: p1Price,
                devices: isAr ? 'جهاز طفل واحد' : '1 Child Device',
                features: isAr
                  ? [
                      'تحديد الموقع المباشر GPS',
                      'حظر التطبيقات وإدارة وقت الشاشة',
                      'تنبيهات الطوارئ SOS',
                      'استشارات الأم والطفل والمصحف',
                    ]
                  : ['Live GPS location', 'App block & screen time', 'SOS alerts', 'Parenting & kids clinic'],
              },
              {
                titleAr: 'باقة هاتفين للأسرة (الأكثر طلباً)',
                titleEn: 'Family 2-Phones Plan',
                price: p2Price,
                devices: isAr ? 'هاتفان للأبناء' : '2 Child Devices',
                highlighted: true,
                features: isAr
                  ? [
                      'تغطية كاملة لهاتفين في وقت واحد',
                      'قفل فوري للشاشة عن بُعد',
                      'تتبع مسار الأمان والبطارية',
                      'دعم فني مباشر وأولوية التفعيل',
                    ]
                  : ['2 child phones linked', 'Remote screen lock', 'Safe zone & battery', 'Priority support'],
              },
              {
                titleAr: 'باقة 3 هواتف (العائلة الكبيرة)',
                titleEn: 'Large Family 3-Phones Plan',
                price: p3Price,
                devices: isAr ? 'حتى 3 هواتف للأبناء' : 'Up to 3 Child Devices',
                features: isAr
                  ? [
                      'حماية حتى 3 هواتف للأبناء',
                      'إدارة شاملة للتطبيقات والأوقات',
                      'جميع خدمات الرعاية الأسرية',
                      'أولوية الدعم الفني على مدار الأسبوع',
                    ]
                  : ['Up to 3 child phones', 'Full parental control', 'All family care tools', '7-day priority support'],
              },
            ].map((plan) => (
              <div
                key={plan.titleEn}
                className={`rounded-2xl p-5 flex flex-col justify-between gap-4 border ${
                  plan.highlighted
                    ? 'bg-[#FFF7F0] dark:bg-[#111114] border-[#FF7900] shadow-md'
                    : 'bg-[#F5F5F7] dark:bg-[#111114] border-neutral-200 dark:border-white/10'
                }`}
              >
                <div className="space-y-3">
                  <div className="text-xs font-black text-[#FF7900]">{plan.devices}</div>
                  <h2 className="text-base font-black text-[#111114] dark:text-white">
                    {isAr ? plan.titleAr : plan.titleEn}
                  </h2>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-[#111114] dark:text-white tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-xs font-black text-[#FF7900]">
                      {isAr ? 'ج.م / شهرياً (EGP)' : 'EGP / month'}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs font-bold text-neutral-700 dark:text-neutral-200 pt-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF7900] shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={onOpenStore}
                  className="w-full min-h-[44px] rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs font-black cursor-pointer transition"
                >
                  {isAr ? 'اشترك الآن في الباقة' : 'Subscribe to Plan'}
                </button>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-neutral-700 dark:text-neutral-200">
              <CreditCard className="w-4 h-4 text-[#FF7900] shrink-0" />
              <span>
                {isAr
                  ? 'طرق الدفع المتاحة: البطاقات البنكية (فيزا / ماستركارد / ميزة)، المحافظ الإلكترونية (فودافون كاش / اتصالات / أورنج)، إنستاباي، وفوري — جميع الأسعار شاملة الضريبة بالجنيه المصري، مع توفر فترة تجربة مجانية قبل الدفع.'
                  : 'Accepted payment methods: Visa, Mastercard, Meeza, Mobile Wallets, InstaPay & Fawry. All prices in EGP inclusive of applicable taxes.'}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* PAGE 3: EXCHANGE, REFUND & CANCELLATION POLICY (/refund) */}
      {page === 'refund' && (
        <section className="rounded-3xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="space-y-2 border-b border-neutral-200 dark:border-white/10 pb-4">
            <div className="inline-flex items-center gap-2 text-xs font-black text-[#FF7900]">
              <RefreshCw className="w-4 h-4" />
              <span>{isAr ? 'سياسة الاستبدال والاسترجاع وإلغاء الاشتراك' : 'Exchange, Refund & Cancellation Policy'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#111114] dark:text-white">
              {isAr
                ? 'سياسة الاستبدال والاسترجاع — تطبيق ماميز (Mammies)'
                : 'Refund, Exchange & Cancellation Policy — Mammies'}
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {isAr
                ? 'متوافقة مع ضوابط البنك المركزي المصري وقانون حماية المستهلك للخدمات الرقمية والاشتراكات'
                : 'Compliant with Central Bank of Egypt and Egyptian Consumer Protection rules for digital services'}
            </p>
          </div>

          <div className="space-y-4 text-xs sm:text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '1. استرجاع المبلغ المدفوع (Refund Policy):' : '1. Subscription Refund:'}
              </h2>
              <p>
                {isAr
                  ? 'يحق للمشترك طلب استرداد كامل المبلغ خلال 14 يوماً من تاريخ الدفع في حالة عدم تفعيل الخدمة بنجاح، أو حدوث عطل تقني يمنع استخدام المزايا الأساسية ولم يتم حله خلال 48 ساعة عمل، أو في حالة تكرار الخصم بالخطأ.'
                  : 'Subscribers may request a full refund within 14 days of payment if the service fails to activate, experiences an unresolved core technical fault within 48 business hours, or in case of duplicate charges.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '2. الاستبدال أو تعديل الباقة (Plan Exchange & Upgrade):' : '2. Plan Exchange & Upgrade:'}
              </h2>
              <p>
                {isAr
                  ? 'يمكن استبدال أو ترقية الباقة الحالية (مثلاً من باقة هاتف واحد إلى باقة هاتفين أو 3 هواتف) في أي وقت دون رسوم إضافية مع احتساب المدة المتبقية من الاشتراك الحالي.'
                  : 'You may exchange or upgrade your active plan (e.g., from 1 phone to 2 or 3 phones) at any time with remaining credit applied.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '3. إلغاء الاشتراك ومدة رد الأموال:' : '3. Cancellation & Refund Timeline:'}
              </h2>
              <p>
                {isAr
                  ? 'يمكن إلغاء الاشتراك في أي وقت لوقف أي تجديد مستقبلي. في حالات الاسترداد المقبولة، يتم إرجاع المبلغ إلى نفس وسيلة الدفع الأصلية (البطاقة البنكية أو المحفظة الإلكترونية) خلال 7 إلى 14 يوم عمل وفقاً لقواعد البنك المصدر.'
                  : 'Subscriptions can be cancelled anytime. Approved refunds are processed back to the original card or wallet within 7 to 14 business days.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFF4EB] dark:bg-[#FF7900]/10 border border-[#FF7900]/40 space-y-1.5">
              <h2 className="font-black text-[#FF7900]">
                {isAr ? '4. كيفية تقديم طلب الاسترجاع أو الاستبدال:' : '4. How to Request a Refund:'}
              </h2>
              <p>
                {isAr
                  ? `أرسل بريد الاشتراك ورقم المعاملة إلى البريد الرسمي (${supportEmail}) أو عبر رقم خدمة العملاء (${supportPhone}) وسيتولى الفريق مراجعة الطلب والرد خلال 24 ساعة.`
                  : `Send your registered email and transaction reference to ${supportEmail} or ${supportPhone}.`}
              </p>
            </div>
          </div>

          {/* Embedded Quick Links to Terms & Contact on same page */}
          <div className="pt-4 border-t border-neutral-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="font-bold text-neutral-600 dark:text-neutral-300">
              {isAr ? 'مقر النشاط: القاهرة، مدينة نصر — مصر' : EGYPT_BUSINESS_INFO.addressEn} · {supportEmail}
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  onSelectPage('terms');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#111114] text-white font-black hover:bg-[#FF7900] transition"
              >
                {isAr ? 'اطلع على الشروط والأحكام' : 'View Terms & Conditions'}
              </a>
              <a
                href="/pricing"
                onClick={(e) => {
                  e.preventDefault();
                  onSelectPage('pricing');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 font-black hover:border-[#FF7900] transition"
              >
                {isAr ? 'عرض الأسعار والباقات' : 'View Pricing'}
              </a>
            </div>
          </div>
        </section>
      )}

      {/* PAGE 4: TERMS & CONDITIONS + PRIVACY POLICY (/terms or /privacy) */}
      {isTermsOrPrivacy && (
        <section className="rounded-3xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="space-y-2 border-b border-neutral-200 dark:border-white/10 pb-4">
            <div className="inline-flex items-center gap-2 text-xs font-black text-[#FF7900]">
              <FileText className="w-4 h-4" />
              <span>
                {isAr ? 'الشروط والأحكام وسياسة الخصوصية' : 'Terms & Conditions and Privacy Policy'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#111114] dark:text-white">
              {isAr
                ? 'الشروط والأحكام وسياسة الخصوصية — ماميز (Mammies)'
                : 'Terms & Conditions and Privacy Policy — Mammies'}
            </h1>
          </div>

          <div className="space-y-4 text-xs sm:text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '1. طبيعة الخدمة ونطاق الاستخدام:' : '1. Service Scope:'}
              </h2>
              <p>
                {isAr
                  ? 'تطبيق ماميز (Mammies) منصة تقنية تقدم خدمات الرعاية الأسرية، الإرشاد التربوي والصحي العام، وأدوات الإدارة الأبوية لهواتف الأبناء بموافقة ولي الأمر داخل الأسرة. الإرشادات الذكية لا تُعد بديلاً عن الاستشارة الطبية المباشرة.'
                  : 'Mammies is a digital SaaS platform offering family care tools, general parenting guidance, and parental device management with family consent.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '2. الاشتراكات والدفع الإلكتروني:' : '2. Subscriptions & Payments:'}
              </h2>
              <p>
                {isAr
                  ? 'تُعرض جميع الأسعار بالجنيه المصري (99 ج.م، 150 ج.م، 200 ج.م شهرياً حسب عدد الأجهزة). تتم معالجة المدفوعات الإلكترونية عبر بوابات دفع مرخصة ولا يقوم التطبيق بتخزين بيانات البطاقات البنكية.'
                  : 'All prices are listed in EGP (99, 150, 200 EGP/month). Online payments are processed securely by licensed payment gateways; card credentials are never stored on our servers.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '3. الخصوصية وحماية بيانات الأسرة:' : '3. Privacy & Data Security:'}
              </h2>
              <p>
                {isAr
                  ? 'نجمع الحد الأدنى اللازم لتشغيل الحساب وربط هواتف الأبناء بشكل مشفّر ومؤمّن بالكامل. لا يتم بيع أو مشاركة بيانات المستخدمين أو الأطفال مع أي أطراف إعلانية ثالثة، ويحق للمستخدم طلب حذف حسابه وبياناته في أي وقت.'
                  : 'We collect only necessary account and linked-device data over encrypted channels and never sell user or child data to third parties.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '4. القانون الحاكم وبيانات التاجر:' : '4. Governing Law & Merchant Contact:'}
              </h2>
              <p>
                {isAr
                  ? `تخضع هذه الشروط لقوانين جمهورية مصر العربية. العنوان: ${EGYPT_BUSINESS_INFO.addressAr} — البريد: ${supportEmail} — الهاتف: ${supportPhone}.`
                  : `Governed by the laws of Egypt. Address: ${EGYPT_BUSINESS_INFO.addressEn} — Email: ${supportEmail} — Phone: ${supportPhone}.`}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <a
              href="/refund"
              onClick={(e) => {
                e.preventDefault();
                onSelectPage('refund');
              }}
              className="px-3.5 py-2 rounded-xl bg-[#FF7900] text-white font-black hover:opacity-95 transition"
            >
              {isAr ? 'سياسة الاستبدال والاسترجاع' : 'Refund & Exchange Policy'}
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onSelectPage('contact');
              }}
              className="px-3.5 py-2 rounded-xl bg-[#111114] text-white font-black hover:bg-[#1E1E24] transition"
            >
              {isAr ? 'بيانات التواصل والعنوان في مصر' : 'Contact & Egypt Address'}
            </a>
          </div>
        </section>
      )}
    </div>
  );
};
