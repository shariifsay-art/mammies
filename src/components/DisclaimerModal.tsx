import React, { useState } from 'react';
import { X, ShieldCheck, AlertCircle, Lock, FileText } from 'lucide-react';
import { Language, Theme } from '../utils/translations';

interface DisclaimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: Language;
  theme?: Theme;
}

export const DisclaimerModal: React.FC<DisclaimerModalProps> = ({
  isOpen,
  onClose,
  language = 'ar',
}) => {
  const [activeTab, setActiveTab] = useState<'disclaimer' | 'privacy'>('disclaimer');
  if (!isOpen) return null;
  const isAr = language === 'ar';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1B1917] max-w-xl w-full rounded-3xl border border-stone-200 dark:border-[#2E2A27] p-6 sm:p-8 shadow-2xl space-y-6 text-right" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-[#2E2A27] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-blue-500/10 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-black text-stone-900 dark:text-stone-50">
              {isAr ? 'الشروط القانونية وسياسة الخصوصية' : 'Legal Terms & Privacy Policy'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-[#24211F] text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-stone-100 dark:bg-[#24211F] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('disclaimer')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'disclaimer'
                ? 'bg-white dark:bg-[#1B1917] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            {isAr ? 'إخلاء المسؤولية القانونية' : 'Legal Disclaimer'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'privacy'
                ? 'bg-white dark:bg-[#1B1917] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
            }`}
          >
            <Lock className="w-4 h-4" />
            {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
          </button>
        </div>

        <div className="space-y-4 text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-h-[50vh] overflow-y-auto pr-1">
          {activeTab === 'disclaimer' ? (
            <>
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs font-medium">
                  {isAr
                    ? 'تطبيق ماميز (Mammies) هو منصة تقنية ومساعد ذكي للإرشاد الأسري والصحي العام، ولا يُعتبر بأي حال من الأحوال بديلاً عن الاستشارة الطبية المباشرة، التشخيص السريري، أو العلاج النفسي المعتمد من الأطباء والمختصين.'
                    : 'Mammies app is a technical platform and smart assistant for general family and health guidance, and is not a substitute for direct medical consultation, clinical diagnosis, or certified professional therapy.'}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-stone-900 dark:text-stone-100">
                  {isAr ? '1. الاستشارات الطبية والأطفال:' : '1. Pediatric & Medical Guidance:'}
                </h4>
                <p>
                  {isAr
                    ? 'الإرشادات والمعلومات المقدمة من "د. مريم" (المساعد الذكي) هي لأغراض التثقيف والإرشاد العام فقط. في حالات الطوارئ الطبية، ارتفاع الحرارة الشديد للرضع أقل من 3 أشهر، أو الإصابات الحادة، يجب التوجه فوراً لأقرب مستشفى أو طبيب مختص.'
                    : 'Guidance from "Dr. Mariam" is for general educational purposes only. In medical emergencies, high fever in infants under 3 months, or acute injuries, seek immediate in-person medical care.'}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-stone-900 dark:text-stone-100">
                  {isAr ? '2. الإرشاد الأسري والنفسي:' : '2. Family & Psychological Guidance:'}
                </h4>
                <p>
                  {isAr
                    ? 'النصائح المقدمة من "أ. سلمى" تهدف لدعم العلاقات الأسرية الإيجابية وحل الخلافات السلوكية اليومية، ولا تغني عن جلسات العلاج الأسري أو الإرشاد النفسي الفردي عند وجود اضطرابات عميقة.'
                    : 'Advice from "Ms. Salma" aims to support positive family dynamics and daily behavioral resolutions, and does not replace formal family therapy or psychological counseling.'}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-stone-900 dark:text-stone-100">
                  {isAr ? '3. ميزات المراقبة وأمان الأسرة:' : '3. Family Monitoring & Safety Features:'}
                </h4>
                <p>
                  {isAr
                    ? 'خاصية ربط هاتف الأبناء ورادار الموقع تعتمد على اتصال الإنترنت وموافقة أطراف الأسرة وأذونات الجهاز، وتُستخدم حصرياً لحماية ورعاية الأبناء ضمن القوانين والأعراف الأسرية. إدارة التطبيق تخلي مسؤوليتها الكاملة عن أي استخدام غير قانوني أو خارج نطاق الرعاية الأسرية المصرح بها.'
                    : 'Child device linking and GPS radar rely on internet connectivity and family consent, and are intended solely for family protection and care. Management disclaims liability for misuse.'}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/40 text-blue-900 dark:text-blue-200 flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <p className="text-xs font-medium">
                  {isAr
                    ? 'نحن نلتزم بحماية خصوصية بياناتك وبيانات أسرتك وأطفالك بأعلى معايير الأمان والتشفير.'
                    : 'We are committed to protecting the privacy of your family and children with the highest standards of security and encryption.'}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-stone-900 dark:text-stone-100">
                  {isAr ? '1. جمع البيانات واستخدامها:' : '1. Data Collection & Use:'}
                </h4>
                <p>
                  {isAr
                    ? 'نقوم بجمع الحد الأدنى اللازم من البيانات (مثل اسم الوالدين، البريد الإلكتروني، إعدادات الأبناء، وسجلات الاستشارات) لتقديم الخدمات بكفاءة. لا يتم بيع أو مشاركة بياناتك مع أي طرف ثالث.'
                    : 'We collect the minimum necessary data to provide services efficiently. Your data is never sold or shared with any third party.'}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-stone-900 dark:text-stone-100">
                  {isAr ? '2. أمان وتشفير البيانات:' : '2. Data Security & Encryption:'}
                </h4>
                <p>
                  {isAr
                    ? 'جميع بيانات الحسابات والمراسلات مشفرة ومحمولة عبر بروتوكولات آمنة (HTTPS) وتخزين سحابي محمي بقواعد أمان صارمة (Firebase Security Rules).'
                    : 'All account data and messages are encrypted and transmitted via secure protocols (HTTPS) and protected cloud storage.'}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-stone-900 dark:text-stone-100">
                  {isAr ? '3. خصوصية الأطفال:' : '3. Children Privacy:'}
                </h4>
                <p>
                  {isAr
                    ? 'معلومات وأنشطة الأبناء المرتبطة بلوحة المراقبة يتم الوصول إليها والتحكم بها حصرياً من قبل الوالدين الحساب المرتبط ولا يتم استخدامها لأي أغراض إعلانية.'
                    : 'Children activities linked to the monitoring dashboard are accessed and controlled exclusively by the linked parent account.'}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-stone-900 dark:text-stone-100">
                  {isAr ? '4. حقوق المستخدم:' : '4. User Rights:'}
                </h4>
                <p>
                  {isAr
                    ? 'يحق لكل مستخدم طلب حذف حسابه وكافة بياناته المرتبطة بالكامل في أي وقت من خلال التواصل مع دعم التطبيق أو إعدادات الحساب.'
                    : 'Every user has the right to request deletion of their account and all associated data at any time.'}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="pt-4 border-t border-stone-200 dark:border-[#2E2A27]">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition cursor-pointer"
          >
            {isAr ? 'فهمت وموافق' : 'Got it & Agree'}
          </button>
        </div>
      </div>
    </div>
  );
};
