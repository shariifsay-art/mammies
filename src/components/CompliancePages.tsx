import React, { useState } from 'react';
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
  Info,
  Trash2,
} from 'lucide-react';
import { deleteUser } from 'firebase/auth';
import { Language } from '../utils/translations';
import { useFirebase } from '../contexts/FirebaseContext';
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
  addressAr: 'جمهورية مصر العربية — القاهرة، المقطم',
  addressEn: 'El Mokattam, Cairo, Egypt',
  emailPrimary: 'shariifsay@gmail.com',
  emailSecondary: 'shariifsay@gmail.com',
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
  const { appConfig, user, openAuthModal } = useFirebase();
  const isAr = language === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleDeleteAccount = async () => {
    if (!user || isDeleting) return;
    setIsDeleting(true);
    setDeleteFeedback(null);
    try {
      await deleteUser(user);
      setConfirmDelete(false);
      setDeleteFeedback({
        type: 'ok',
        text: isAr
          ? 'تم حذف حساب الدخول الخاص بكِ بنجاح. تُزال أي سجلات متبقية على الخادم خلال 15 يوم عمل بحد أقصى.'
          : 'Your account sign-in has been deleted. Any remaining server records are removed within 15 working days.',
      });
    } catch (err: any) {
      const code = String(err?.code || '');
      setDeleteFeedback({
        type: 'err',
        text:
          code === 'auth/requires-recent-login'
            ? isAr
              ? 'لأمان حسابكِ، يرجى تسجيل الخروج وإعادة الدخول ثم الضغط على حذف الحساب مجدداً.'
              : 'For security, please sign out, sign back in, and retry account deletion.'
            : isAr
            ? 'تعذر حذف الحساب تلقائياً الآن. يمكنكِ أيضاً إرسال طلب عبر البريد الرسمي ليتم الحذف خلال 15 يوم عمل.'
            : 'Could not delete automatically right now. You may email us to complete deletion within 15 working days.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const supportEmail = EGYPT_BUSINESS_INFO.emailPrimary;
  const hasSecondaryEmail = false;

  const navTabs: Array<{ id: CompliancePageId; href: string; labelAr: string; labelEn: string }> = [
    { id: 'contact', href: '/contact', labelAr: 'العنوان والتواصل في مصر', labelEn: 'Contact & Egypt Address' },
    { id: 'pricing', href: '/pricing', labelAr: 'الباقات والأسعار', labelEn: 'Pricing & Plans' },
    { id: 'refund', href: '/refund', labelAr: 'الاستبدال والاسترجاع', labelEn: 'Refund & Exchange' },
    { id: 'terms', href: '/terms', labelAr: 'الشروط والخصوصية', labelEn: 'Terms & Privacy' },
  ];

  const isTermsOrPrivacy = page === 'terms' || page === 'privacy';

  if (page === 'about-developer') {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 space-y-6" dir="ltr">
        <button
          type="button"
          onClick={onBackHome}
          className="text-xs font-medium text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        <div className="space-y-2 text-sm sm:text-base text-neutral-800 dark:text-neutral-200 leading-relaxed">
          <p>
            Mammies is developed by Sherif Khalaf Abdelhamid (شريف خلف عبدالحميد), individual developer.
          </p>
          <p>
            Contact:{' '}
            <a
              href="mailto:Shariifsay@gmail.com"
              className="underline hover:text-[#FF7900] transition"
            >
              Shariifsay@gmail.com
            </a>
          </p>
        </div>
      </div>
    );
  }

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
          className="min-h-[44px] px-4 py-2 rounded-xl orange-luxury-card text-white text-xs sm:text-sm font-black flex items-center gap-2 cursor-pointer transition hover:brightness-110"
        >
          <BackIcon className="w-4 h-4 text-[#FF7900]" />
          <span>{isAr ? 'العودة إلى الرئيسية' : 'Back to Home'}</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-black text-[#FF7900]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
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
              {isAr ? 'تواصل معنا — ماميز (Mammies)' : 'Contact Us — Mammies'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'منصة وتطبيق ماميز لتقديم خدمات رقمية لمتابعة ورعاية الأسرة وأدوات إدارة هواتف الأبناء بموافقة ولي الأمر.'
                : 'Mammies digital platform for family care, parenting tools, and parental child phone management.'}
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
                <span>{isAr ? 'البريد الإلكتروني الرسمي للدعم وحذف الحساب' : 'Official Support & Data Deletion Email'}</span>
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
                <ShieldCheck className="w-4 h-4" />
                <span>{isAr ? 'قناة الدعم الرسمية' : 'Official Support Channel'}</span>
              </div>
              <p className="text-sm font-bold text-[#111114] dark:text-white leading-relaxed">
                {isAr
                  ? 'نستقبل كافة الاستفسارات وطلبات الحساب عبر البريد الإلكتروني الرسمي أعلاه.'
                  : 'All inquiries and account requests are handled via our official email above.'}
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
              <span>{isAr ? 'حالة الاشتراك والباقات المستقبلية (EGP)' : 'Subscription Status & Planned Tiers (EGP)'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#111114] dark:text-white">
              {isAr ? 'الباقات والأسعار — تطبيق ماميز (Mammies)' : 'Mammies Pricing & Plans'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'ابدئي بفترة مجانية كاملة لمدة 3 أيام، وبعدها اختاري الباقة الشهرية المناسبة لعدد هواتف أبنائكِ بتفعيل تلقائي فوري.'
                : 'Start with a full 3-day free trial, then select the monthly plan matching your child phones with instant automatic activation.'}
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl orange-luxury-card border border-[#FF7900]/45 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm font-bold leading-relaxed">
              <Info className="w-5 h-5 text-[#FF7900] shrink-0 mt-0.5" />
              <span>
                {isAr
                  ? 'ماميز — عينكِ التي لا تنام على أسرتكِ. استمتعي بتجربة كاملة لمدة 3 أيام، وادفعي إلكترونياً بأمان تام عند اختيار باقتكِ الشهرية.'
                  : 'Mammies watches over your family every day. Enjoy a 3-day free trial and secure online checkout when selecting your monthly plan.'}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenStore}
              className="min-h-[42px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs font-black whitespace-nowrap cursor-pointer shrink-0"
            >
              {isAr ? 'عرض الباقات والاشتراك' : 'Open Plans'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                titleAr: 'هاتف الأم + هاتف الابن',
                titleEn: 'Mom + 1 Child Phone',
                price: 99,
                devices: isAr ? 'هاتف الأم + هاتف طفل واحد' : 'Mom + 1 Child Device',
                features: isAr
                  ? [
                      'ربط هاتف ابن واحد بحساب الأم',
                      'تنظيم وقت الشاشة وتقييد التطبيقات',
                      'متابعة الموقع عند تفعيل إذن GPS',
                      'أجندة الأسرة والإرشادات الأسرية',
                    ]
                  : ['Link 1 child device', 'Screen time & app controls', 'GPS with permission', 'Family Agenda & Guidance'],
              },
              {
                titleAr: 'هاتف الأم + هاتفين للأبناء',
                titleEn: 'Mom + 2 Child Phones',
                price: 150,
                devices: isAr ? 'هاتف الأم + هاتفان للأبناء' : 'Mom + 2 Child Devices',
                highlighted: true,
                features: isAr
                  ? [
                      'ربط هاتفين للأبناء بحساب الأم',
                      'إدارة مستقلة لكل هاتف',
                      'قفل الشاشة وتنبيهات الطوارئ SOS',
                      'كل أدوات الأسرة ويوميات الرضيع',
                    ]
                  : ['Link 2 child phones', 'Per-device controls', 'Screen lock & SOS alerts', 'All family & baby tools'],
              },
              {
                titleAr: 'هاتف الأم + 3 هواتف للأبناء',
                titleEn: 'Mom + 3 Child Phones',
                price: 200,
                devices: isAr ? 'هاتف الأم + 3 هواتف (وكل هاتف إضافي +50 ج.م)' : 'Mom + 3 Phones (+50 EGP per extra)',
                features: isAr
                  ? [
                      'ربط 3 هواتف للأبناء بحساب الأم',
                      'إضافة أي هاتف إضافي بـ 50 ج.م شهرياً',
                      'إدارة التطبيقات والأوقات والمناطق الآمنة',
                      'جميع خدمات الرعاية الأسرية في التطبيق',
                    ]
                  : ['Link 3 child phones', '+50 EGP per extra phone', 'App controls & safe zones', 'All family care tools'],
              },
            ].map((plan) => (
              <div
                key={plan.titleEn}
                className={`rounded-2xl p-5 flex flex-col justify-between gap-4 border ${
                  plan.highlighted
                    ? 'bg-[#FFF7F0] dark:bg-[#111114] border-[#FF7900] shadow-xs'
                    : 'bg-[#F5F5F7] dark:bg-[#111114] border-neutral-200 dark:border-white/10'
                }`}
              >
                <div className="space-y-3">
                  <div className="text-xs font-black text-[#FF7900]">{plan.devices}</div>
                  <h2 className="text-base font-black text-[#111114] dark:text-white">
                    {isAr ? plan.titleAr : plan.titleEn}
                  </h2>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-[#111114] dark:text-white tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-xs font-black text-[#FF7900]">
                      {isAr ? 'ج.م / شهرياً' : 'EGP / month'}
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
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FF7900] hover:bg-[#e66d00] text-white text-xs font-black flex items-center justify-center text-center cursor-pointer transition"
                >
                  {isAr ? 'ابدئي تجربتكِ 3 أيام مجاناً' : 'Start 3-Day Free Trial'}
                </button>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 text-xs font-bold text-neutral-700 dark:text-neutral-200 leading-relaxed">
            {isAr
              ? 'ملاحظة: سعر أي هاتف إضافي فوق 3 هواتف هو +50 ج.م شهرياً. تبدأ كل الحسابات الجديدة بفترة تجربة مجانية لمدة 3 أيام مع تفعيل تلقائي فوري عند الاشتراك.'
              : 'Note: Each additional child device above 3 phones is +50 EGP/month. All new accounts start with a 3-day free trial and instant activation on checkout.'}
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
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'توفر منصة ماميز فترة تجربة مجانية كاملة لمدة 3 أيام قبل أي اشتراك، وتضمن سياسة واضحة وعادلة لمراجعة طلبات الاسترجاع.'
                : 'Mammies offers a full 3-day free trial before any subscription, backed by a clear and fair refund review policy.'}
            </p>
          </div>

          <div className="space-y-4 text-xs sm:text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '1. فترة التجربة المجانية (3 أيام):' : '1. 3-Day Free Trial:'}
              </h2>
              <p>
                {isAr
                  ? 'يحصل كل حساب جديد على 3 أيام مجانية لتجربة كافة أدوات التطبيق والتأكد من مناسبتها لأسرتكِ دون أي التزام.'
                  : 'Every new account receives 3 free days to explore all family features without obligation.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '2. طلبات الاسترجاع ومراجعة الفواتير:' : '2. Refund & Billing Review:'}
              </h2>
              <p>
                {isAr
                  ? 'يحق للمستخدم طلب مراجعة أو استرداد قيمة الاشتراك في حالة عدم تفعيل الخدمة تلقائياً أو حدوث خطأ في الخصم أو عطل تقني يمنع الاستخدام الأساسي.'
                  : 'Users may request a refund review if service fails to activate, a billing error occurs, or a core technical issue prevents usage.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFF4EB] dark:bg-[#FF7900]/10 border border-[#FF7900]/40 space-y-1.5">
              <h2 className="font-black text-[#FF7900]">
                {isAr ? '3. التواصل الرسمي:' : '3. Official Contact:'}
              </h2>
              <p>
                {isAr
                  ? `لأي استفسار أو طلب بخصوص الحساب أو الفواتير، يرجى مراسلتنا عبر البريد الرسمي (${supportEmail}).`
                  : `For any account or billing request, please email us at ${supportEmail}.`}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="font-bold text-neutral-600 dark:text-neutral-300">
              {isAr ? 'مقر النشاط: القاهرة، المقطم — مصر' : EGYPT_BUSINESS_INFO.addressEn} · {supportEmail}
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  onSelectPage('terms');
                }}
                className="px-3.5 py-2 rounded-xl bg-[#111114] text-white font-black hover:bg-[#FF7900] transition"
              >
                {isAr ? 'الشروط والخصوصية' : 'Terms & Privacy'}
              </a>
              <a
                href="/pricing"
                onClick={(e) => {
                  e.preventDefault();
                  onSelectPage('pricing');
                }}
                className="px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 font-black hover:border-[#FF7900] transition"
              >
                {isAr ? 'عرض الباقات' : 'View Pricing'}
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
                  ? 'تطبيق ماميز (Mammies) منصة تقنية تقدم أدوات لتنظيم شؤون الأسرة، إرشادات تربوية وصحية عامة، وأدوات لربط هاتف الطفل بولي الأمر بموافقة داخل الأسرة. الإرشادات الذكية في التطبيق لأغراض التثقيف فقط ولا تُعد بديلاً عن الطبيب المختص.'
                  : 'Mammies provides family organization tools, general parenting guidance, and parental device management within the family. Smart guidance is educational only and does not replace medical care.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '2. الباقات والدفع الإلكتروني:' : '2. Plans & Online Payments:'}
              </h2>
              <p>
                {isAr
                  ? 'تبدأ الحسابات الجديدة بفترة تجربة مجانية لمدة 3 أيام، وبعدها تتاح الباقات الشهرية (99 ج.م لهاتف الابن، 150 ج.م لهاتفين، 200 ج.م لـ 3 هواتف، و+50 ج.م لأي هاتف إضافي) عبر صفحة دفع إلكتروني آمنة وتفعيل تلقائي فوري دون أي تجديد تلقائي خفي.'
                  : 'New accounts receive a 3-day free trial, followed by monthly plans (99 / 150 / 200 EGP + 50 EGP per extra device) via secure online checkout with instant activation and no hidden auto-charges.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-2">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '3. البيانات التي يجمعها التطبيق وكيف تُحفظ:' : '3. Data We Collect & How It Is Stored:'}
              </h2>
              <ul className="list-disc ps-5 space-y-1">
                <li>
                  {isAr
                    ? 'بيانات الحساب عند التسجيل: الاسم والبريد الإلكتروني (أو حساب Google)، ورقم الواتساب اختيارياً إذا أدخلتيه للتواصل.'
                    : 'Account details: name, email (or Google account), and optional WhatsApp contact if provided.'}
                </li>
                <li>
                  {isAr
                    ? 'بيانات ربط هاتف الطفل: كود الأسرة، لقب الطفل أو نوع الجهاز، حالة البطارية والاتصال، وإحداثيات الموقع الجغرافي فقط عند منح إذن الموقع GPS على هاتف الطفل.'
                    : 'Child phone link data: family code, device label, battery/online state, and GPS location only when permission is granted on the child phone.'}
                </li>
                <li>
                  {isAr
                    ? 'المحتوى الاختياري: ملاحظات «أجندة الأسرة» أو سجل الرضيع والتطعيمات التي تدخلينها بنفسك، وتُحفظ محلياً في المتصفح أو في حسابكِ على Google Firebase.'
                    : 'Optional notes: Family Agenda and baby logs stored locally or in your Google Firebase account.'}
                </li>
              </ul>
              <p className="pt-1">
                {isAr
                  ? 'الأذونات المستخدمة والغرض منها: (1) الموقع الجغرافي GPS وفي الخلفية (فقط على هاتف الطفل بعد موافقة صريحة لمتابعة الأمان الأسري)، (2) بيانات استخدام التطبيقات (لحساب وقت الشاشة اليومي)، (3) مسؤول الجهاز Device Admin (لقفل الشاشة وقت النوم أو بأمر ولي الأمر)، (4) الإشعارات (لإرسال تنبيهات الطوارئ SOS وأوامر الحماية)، (5) المصادقة البيومترية أو رمز الأم (لحماية إعدادات الطفل). لا تُستخدم أذونات إمكانية الوصول (Accessibility) إلا في نسخة المتاجر الكاملة لحظر التطبيقات التي يختارها ولي الأمر فقط.'
                  : 'Permissions & purpose: Location/background GPS (child safety tracking after explicit consent), Usage Stats (screen time), Device Admin (parental screen lock), Notifications (SOS & alerts), and Biometric/PIN (settings protection). Accessibility (when present in the store edition) is strictly limited to parent-selected app blocking.'}
              </p>
              <p className="pt-1">
                {isAr
                  ? 'حزم الطرف الثالث (Third-Party SDKs): نستخدم Google Firebase (Authentication وCloud Firestore وCloud Messaging)، وGoogle Sign-In، وخدمات تحديد الموقع في النظام عبر HTTPS وبقواعد صلاحيات تفصل بيانات كل مستخدم، ولا نبيع أو نشارك بياناتكِ أو بيانات أطفالكِ لأغراض إعلانية.'
                  : 'Third-Party SDKs: Google Firebase (Authentication, Cloud Firestore, Cloud Messaging), Google Sign-In, and system Location Services over HTTPS with strict per-user rules. Data is never sold for advertising.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFF4EB] dark:bg-[#FF7900]/10 border border-[#FF7900]/40 space-y-3">
              <h2 className="font-black text-[#FF7900] flex items-center gap-2">
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>{isAr ? '4. حذف الحساب والبيانات نهائياً (مباشرة داخل التطبيق):' : '4. Delete Your Account & Data (In-App):'}</span>
              </h2>
              <p>
                {isAr
                  ? `يمكنكِ حذف حسابكِ مباشرة من الزر أدناه دون الحاجة للاتصال بنا. وفي جميع الأحوال تُنفّذ طلبات حذف البيانات المرتبطة نهائياً خلال مدة لا تتجاوز 15 يوم عمل. يمكنكِ أيضاً مراسلتنا على (${supportEmail}${hasSecondaryEmail ? ` أو ${EGYPT_BUSINESS_INFO.emailSecondary}` : ''}).`
                  : `You can delete your account directly below. All associated data deletion requests are completed within 15 working days or less. You may also email ${supportEmail}${hasSecondaryEmail ? ` or ${EGYPT_BUSINESS_INFO.emailSecondary}` : ''}.`}
              </p>

              {deleteFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-bold border ${
                    deleteFeedback.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {deleteFeedback.text}
                </div>
              )}

              {user ? (
                confirmDelete ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs font-black text-rose-700 dark:text-rose-300 w-full sm:w-auto">
                      {isAr ? 'تأكيد حذف الحساب نهائياً؟ لا يمكن التراجع.' : 'Confirm permanent deletion? Cannot be undone.'}
                    </span>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={handleDeleteAccount}
                      className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                    >
                      {isDeleting ? (isAr ? 'جارٍ الحذف...' : 'Deleting...') : isAr ? 'نعم، احذف حسابي' : 'Yes, delete'}
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-[#18181B] border border-neutral-300 dark:border-white/20 text-[#111114] dark:text-white text-xs font-bold cursor-pointer"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{isAr ? 'حذف حسابي وبياناتي نهائياً' : 'Delete My Account'}</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="min-h-[40px] px-4 rounded-xl bg-[#111114] hover:bg-[#FF7900] text-white text-xs font-black cursor-pointer transition"
                >
                  {isAr ? 'سجّلي الدخول لحذف حسابكِ مباشرة' : 'Sign in to delete your account'}
                </button>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
              <h2 className="font-black text-[#111114] dark:text-white">
                {isAr ? '5. بيانات إدارة التطبيق:' : '5. Operator Contact:'}
              </h2>
              <p>
                {isAr
                  ? `العنوان: ${EGYPT_BUSINESS_INFO.addressAr} — البريد الرسمي: ${supportEmail}.`
                  : `Address: ${EGYPT_BUSINESS_INFO.addressEn} — Official Email: ${supportEmail}.`}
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
