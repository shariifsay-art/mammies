import React, { useState } from 'react';
import {
  Smartphone,
  Apple,
  Monitor,
  HelpCircle,
  ChevronDown,
} from 'lucide-react';

export const InstallGuideSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'android' | 'ios' | 'desktop'>('android');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqs = [
    {
      q: 'لماذا التثبيت بهذه الطريقة (PWA) أفضل من ملفات APK الخارجية؟',
      a: 'تطبيقات PWA مدعومة ومعتمدة رسمياً من Google و Apple و Microsoft. يتم تثبيتها بأمان تام دون الحاجة لتفعيل "مصادر غير معروفة" أو المخاطرة بملفات غير موقعة.',
    },
    {
      q: 'كم يبلغ حجم تطبيق ماميز على ذاكرة هاتفي؟',
      a: 'حجم تطبيق ماميز أقل من 1 ميجابايت، مما يجعله فائق الخفة وسريع التشغيل ولا يستهلك مساحة تخزين هاتفك.',
    },
    {
      q: 'هل يعمل تطبيق ماميز عند انقطاع الإنترنت؟',
      a: 'نعم تماماً، يتيح لكِ متابعة سجل الرضاعة وجدول التطعيمات وحاسبة الحمل حتى بدون اتصال بالإنترنت.',
    },
    {
      q: 'لماذا تظهر رسالة "خطأ في حزمة البيانات" عند محاولة تثبيت ملف APK؟',
      a: 'هواتف أندرويد الحديثة ترفض ملفات APK التجريبية غير الموقعة بشهادات متجر Google Play وتعطي رسالة (Parse Error). الحل المضمون هو الضغط على "تنزيل وتثبيت تطبيق ماميز الآن" لتثبيته بنقرة واحدة عبر Chrome.',
    },
    {
      q: 'كيف يمكنني حذف التطبيق في أي وقت؟',
      a: 'اضغطي مطولاً على أيقونة التطبيق في شاشة هاتفك الرئيسية، ثم اختاري "إلغاء التثبيت" (Uninstall) أو "حذف".',
    },
  ];

  const stepsData = {
    android: [
      { n: '01', title: 'اضغطي زر التنزيل', desc: 'انقري على زر التثبيت الرئيسي بأعلى الصفحة، أو اضغطي الثلاث نقاط (⋮) في متصفح Chrome.' },
      { n: '02', title: 'تأكيد التثبيت (Install)', desc: 'ستظهر نافذة صغيرة من نظام أندرويد لتأكيد تثبيت التطبيق على شاشتك، اضغطي «تثبيت».' },
      { n: '03', title: 'فتح التطبيق واستخدامه', desc: 'تظهر أيقونة ماميز في شاشة هاتفك جاهزة للعمل بشاشة كاملة وحتى بدون إنترنت.' },
    ],
    ios: [
      { n: '01', title: 'زر المشاركة (Share)', desc: 'افتحي الصفحة في متصفح Safari على آيفون، ثم اضغطي أيقونة المشاركة بالأسفل.' },
      { n: '02', title: 'إضافة للشاشة الرئيسية', desc: 'مرري للأسفل في قائمة المشاركة واضغطي على «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).' },
      { n: '03', title: 'اضغطي إضافة (Add)', desc: 'انقري «إضافة» بأعلى الزاوية لتظهر أيقونة ماميز وتعمل كتطبيق مستقل بدون شريط سفاري.' },
    ],
    desktop: [
      { n: '01', title: 'أيقونة شريط العنوان', desc: 'في Chrome أو Edge، اضغطي أيقونة التثبيت الصغيرة بجانب رابط الموقع بالأعلى.' },
      { n: '02', title: 'تأكيد التثبيت', desc: 'اضغطي «تثبيت» لتشغيل ماميز على سطح المكتب أو قائمة Start بنقرة واحدة.' },
      { n: '03', title: 'نافذة مستقلة', desc: 'يفتح التطبيق في نافذة هادئة وخفيفة بعيداً عن تبويبات المتصفح المزدحمة.' },
    ],
  }[activeTab];

  return (
    <section
      id="guide-section"
      className="py-14 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-b border-stone-200 dark:border-[#2E2A27]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div className="space-y-2 max-w-xl">
          <div className="text-xs font-bold tracking-wide text-[#1D4ED8] dark:text-[#60A5FA]">
            إرشادات التثبيت لجميع الأجهزة
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-stone-900 dark:text-stone-50">
            دليل التثبيت والأسئلة الشائعة
          </h2>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-[#F3EFE8] dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('android')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'android'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>أندرويد</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ios')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'ios'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <Apple className="w-3.5 h-3.5" />
            <span>آيفون</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('desktop')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'desktop'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>كمبيوتر</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
        {stepsData.map((step) => (
          <div
            key={step.n}
            className="p-5 rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-2"
          >
            <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
              {step.n}
            </div>
            <h3 className="text-sm font-black text-stone-900 dark:text-stone-50">{step.title}</h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">{step.desc}</p>
          </div>
        ))}
      </div>

      {/* FAQ */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-4">
        <div className="flex items-center gap-2 font-black text-base sm:text-lg text-stone-900 dark:text-stone-50">
          <HelpCircle className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
          <span>الأسئلة الشائعة حول التثبيت</span>
        </div>

        <div className="divide-y divide-stone-200 dark:divide-[#2E2A27]">
          {faqs.map((faq, idx) => (
            <div key={idx} className="py-1">
              <button
                type="button"
                onClick={() => toggleFaq(idx)}
                className="w-full py-3.5 text-right flex items-center justify-between gap-4 text-xs sm:text-sm font-bold text-stone-800 dark:text-stone-100 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition cursor-pointer"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-stone-400 transition-transform duration-200 shrink-0 ${
                    openFaq === idx ? 'rotate-180 text-[#1D4ED8]' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="pb-4 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
