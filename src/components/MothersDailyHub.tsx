import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Heart,
  BookOpen,
  NotebookPen,
  CheckCircle2,
  Sun,
  Coffee,
  Calendar,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { Language } from '../utils/translations';

interface MothersDailyHubProps {
  language: Language;
  onOpenQuran: () => void;
  onOpenAgenda: () => void;
  onOpenGuidance: () => void;
}

type MomCategory = 'all' | 'parenting' | 'routine' | 'wellbeing' | 'family';

interface DailyCard {
  id: string;
  category: Exclude<MomCategory, 'all'>;
  catLabelAr: string;
  catLabelEn: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  tipAr: string;
  tipEn: string;
  bgClass: string;
  textClass: string;
}

const DAILY_MOMS_LIBRARY: DailyCard[] = [
  {
    id: 'calm-choices',
    category: 'parenting',
    catLabelAr: 'تربية هادئة',
    catLabelEn: 'Calm Parenting',
    titleAr: 'قاعدة الاختيارين بدلاً من الأوامر المباشرة',
    titleEn: 'The Two-Choice Rule',
    bodyAr: 'حين يشعر طفلكِ بمساحة صغيرة للاختيار، تقلّ نوبات العناد تلقائياً. أعطيه خيارين مقبولين بالنسبة لكِ واتركي له قرار التنفيذ.',
    bodyEn: 'Small choices reduce power struggles. Offer two options you are happy with and let your child decide.',
    tipAr: 'مثال اليوم: «تحب تخلّص الواجب قبل العشاء ولا بعده بـ 10 دقائق؟»',
    tipEn: 'Try today: “Do you want homework before dinner or 10 minutes after?”',
    bgClass: 'bg-[#FFF5EB] dark:bg-orange-500/15',
    textClass: 'text-[#E06D10] dark:text-orange-300',
  },
  {
    id: 'screen-handoff',
    category: 'routine',
    catLabelAr: 'تنظيم اليوم',
    catLabelEn: 'Daily Rhythm',
    titleAr: 'إنهاء وقت الشاشة بدون توتر أو جدال',
    titleEn: 'Smooth Screen Transitions',
    bodyAr: 'المفاجأة عند سحب الهاتف تثير المقاومة. تنبيه هادئ قبل الانتهاء بخمس دقائق مع بديل جاهز يختصر نصف الجدل اليومي.',
    bodyEn: 'Sudden shutdowns trigger resistance. A gentle 5-minute heads-up with an offline activity prevents friction.',
    tipAr: 'خطوة عملية: اربطي انتهاء الشاشة بنشاط ثابت ومحبب (كوب عصير، رسم، أو لعبة سريعة).',
    tipEn: 'Practical step: pair screen end with a predictable fun moment.',
    bgClass: 'bg-[#EEF2FB] dark:bg-indigo-500/15',
    textClass: 'text-[#4338CA] dark:text-indigo-300',
  },
  {
    id: 'mom-pause',
    category: 'wellbeing',
    catLabelAr: 'راحة الأم',
    catLabelEn: 'Mom Wellbeing',
    titleAr: 'عشر دقائق صمت لكِ وحدكِ ليست رفاهية',
    titleEn: 'Ten Quiet Minutes Matter',
    bodyAr: 'هدوء البيت يبدأ من طاقتكِ أنتِ. كوب دافئ وتنفس بطيء لعدة دقائق يعيدان توازنكِ ويجعلان رد فعلكِ أهدأ مع أطفالكِ.',
    bodyEn: 'A calm home starts with your energy. A few quiet minutes reset your patience for the whole evening.',
    tipAr: 'تذكّري: الأم الهادئة ليست مثالية، بل أم تسمح لنفسها باستراحة قصيرة.',
    tipEn: 'Remember: calm mothers are not perfect—they simply allow short pauses.',
    bgClass: 'bg-[#FDF0F2] dark:bg-rose-500/15',
    textClass: 'text-[#BE123C] dark:text-rose-300',
  },
  {
    id: 'bedtime-bond',
    category: 'family',
    catLabelAr: 'دفء الأسرة',
    catLabelEn: 'Family Bond',
    titleAr: 'دقيقتان قبل النوم تصنعان أماناً طويل المدى',
    titleEn: 'Two Minutes Before Sleep',
    bodyAr: 'سؤال واحد بسيط قبل النوم («إيه أحلى حاجة حصلت النهاردة؟») يفتح قلب طفلكِ ويكشف لكِ تفاصيل يومه بدون تحقيق.',
    bodyEn: 'One gentle bedtime question opens your child’s heart far more than long interviews after school.',
    tipAr: 'اجعلي الهواتف خارج غرفة النوم قبل الموعد بـ 30 دقيقة لنوم أعمق.',
    tipEn: 'Keep phones outside the bedroom 30 minutes before sleep.',
    bgClass: 'bg-[#EBF7F5] dark:bg-teal-500/15',
    textClass: 'text-[#0F766E] dark:text-teal-300',
  },
  {
    id: 'praise-effort',
    category: 'parenting',
    catLabelAr: 'تربية هادئة',
    catLabelEn: 'Calm Parenting',
    titleAr: 'امدحي المجهود لا النتيجة فقط',
    titleEn: 'Praise Effort, Not Just Results',
    bodyAr: 'مدح المحاولة والمثابرة يعلّم طفلكِ الشجاعة عند الخطأ، بدلاً من الخوف من الفشل أو الكسل عن التجربة.',
    bodyEn: 'Praising effort builds resilience when tasks feel hard, rather than fear of making mistakes.',
    tipAr: 'قولي: «فخورة إنك حاولت تاني لحد ما عرفت تحلها».',
    tipEn: 'Say: “I love how you kept trying until you figured it out.”',
    bgClass: 'bg-[#F4F0FC] dark:bg-violet-500/15',
    textClass: 'text-[#6D28D9] dark:text-violet-300',
  },
  {
    id: 'morning-smooth',
    category: 'routine',
    catLabelAr: 'تنظيم اليوم',
    catLabelEn: 'Daily Rhythm',
    titleAr: 'تحضير 3 أشياء مساءً يوفر صباحاً هادئاً',
    titleEn: 'Calm Mornings Start Tonight',
    bodyAr: 'تجهيز الملابس والحقيبة ووجبة الإفطار السريعة من المساء يمنح أسرتكِ بداية يوم بدون استعجال أو صراخ.',
    bodyEn: 'Preparing clothes, bags, and breakfast ideas the night before removes morning rush.',
    tipAr: 'أشركي أطفالكِ في اختيار ملابسهم قبل النوم كروتين ممتع.',
    tipEn: 'Let kids pick their outfit before bedtime.',
    bgClass: 'bg-[#EEF6FB] dark:bg-sky-500/15',
    textClass: 'text-[#0369A1] dark:text-sky-300',
  },
];

const DAILY_CHECKLIST_ITEMS = [
  { id: 'water', ar: 'شرب كوب ماء الآن قبل أي مهمة', en: 'Drink a glass of water right now' },
  { id: 'hug', ar: 'حضن دافئ أو كلمة تشجيع لكل طفل', en: 'One warm hug or kind word per child' },
  { id: 'screens', ar: 'مراجعة وقت الشاشة وتفعيل الهدوء المسائي', en: 'Review screen time before evening' },
  { id: 'pause', ar: '10 دقائق راحة خاصة بكِ بعيداً عن الشاشات', en: '10 screen-free minutes just for you' },
];

export const MothersDailyHub: React.FC<MothersDailyHubProps> = ({
  language,
  onOpenQuran,
  onOpenAgenda,
  onOpenGuidance,
}) => {
  const { appConfig } = useFirebase();
  const isAr = language === 'ar';
  const [category, setCategory] = useState<MomCategory>('all');

  const todayKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  }, []);

  const dayOfYear = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  }, []);

  const dateLabel = useMemo(
    () =>
      new Date().toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
    [isAr]
  );

  const featuredCard = DAILY_MOMS_LIBRARY[dayOfYear % DAILY_MOMS_LIBRARY.length];

  const [checked, setChecked] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`mammies_mom_daily_${todayKey}`);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const toggleCheck = (id: string) => {
    setChecked((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(`mammies_mom_daily_${todayKey}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const filtered =
    category === 'all'
      ? DAILY_MOMS_LIBRARY
      : DAILY_MOMS_LIBRARY.filter((c) => c.category === category);

  return (
    <section className="py-5 sm:py-7 px-3 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#181B22] dark:text-white tracking-tight flex items-center gap-2">
            <span>{isAr ? 'ركن الأمهات اليومي' : 'Daily Mothers Hub'}</span>
          </h1>
          <p className="text-xs text-[#647082] dark:text-neutral-400 mt-0.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#F26E1B]" />
            <span>{dateLabel}</span>
            <span>·</span>
            <span>{isAr ? 'محتوى هادئ ومتجدد كل يوم' : 'Fresh daily guidance'}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenGuidance}
          className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-[#17191E] border border-[#E8ECF2] dark:border-white/10 hover:border-[#F26E1B]/50 text-[#181B22] dark:text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
        >
          <Heart className="w-4 h-4 text-[#BE123C]" />
          <span>{isAr ? 'إرشادات أسرية' : 'Family Guidance'}</span>
        </button>
      </div>

      {/* Live Owner Daily Note (if published from Admin Dashboard) */}
      {appConfig.announcementActive && (appConfig.announcementTitle || appConfig.announcementBody) && (
        <div className="rounded-3xl mammies-peach-strip p-5 space-y-1.5">
          <div className="text-xs font-black text-[#C25408] dark:text-orange-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            <span>{isAr ? 'رسالة اليوم لكِ من ماميز' : 'Today’s Note from Mammies'}</span>
          </div>
          {appConfig.announcementTitle && (
            <div className="text-base font-black text-[#181B22] dark:text-white">
              {appConfig.announcementTitle}
            </div>
          )}
          <p className="text-xs sm:text-sm text-[#525B6B] dark:text-neutral-200 leading-relaxed">
            {appConfig.announcementBody}
          </p>
        </div>
      )}

      {/* Featured Daily Card */}
      <div className="rounded-3xl mammies-hero-surface p-6 sm:p-8 space-y-3">
        <div className="flex items-center gap-2 text-xs font-black text-[#E06D10] dark:text-orange-300">
          <Sun className="w-4 h-4" />
          <span>
            {isAr ? 'موضوع اليوم' : 'Today’s Focus'} · {isAr ? featuredCard.catLabelAr : featuredCard.catLabelEn}
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-[#181B22] dark:text-white leading-snug [text-wrap:balance]">
          {isAr ? featuredCard.titleAr : featuredCard.titleEn}
        </h2>
        <p className="text-sm text-[#525B6B] dark:text-neutral-300 leading-relaxed max-w-2xl">
          {isAr ? featuredCard.bodyAr : featuredCard.bodyEn}
        </p>
        <div className="pt-1 text-xs font-bold text-[#0F766E] dark:text-teal-300">
          {isAr ? featuredCard.tipAr : featuredCard.tipEn}
        </div>
      </div>

      {/* Quick Daily Self-Care Checklist + Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 mammies-soft-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-xl bg-[#FFF5EB] dark:bg-orange-500/15 text-[#E06D10] flex items-center justify-center">
                <Coffee className="w-4 h-4" />
              </span>
              <h3 className="text-sm sm:text-base font-black text-[#181B22] dark:text-white">
                {isAr ? 'قائمة يومكِ الهادئة' : 'Your Calm Daily Checklist'}
              </h3>
            </div>
            <span className="text-xs font-black text-[#0F766E] tabular-nums">
              {checked.length} / {DAILY_CHECKLIST_ITEMS.length}
            </span>
          </div>

          <div className="space-y-2">
            {DAILY_CHECKLIST_ITEMS.map((item) => {
              const done = checked.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleCheck(item.id)}
                  className={`w-full p-3 rounded-2xl border flex items-center gap-3 text-start transition cursor-pointer ${
                    done
                      ? 'bg-[#EBF7F5] dark:bg-teal-950/25 border-emerald-200/80 dark:border-teal-800/50 text-[#0F766E] dark:text-teal-300'
                      : 'bg-[#F8F9FB] dark:bg-[#111318] border-[#ECEEF3] dark:border-white/8 text-[#181B22] dark:text-white hover:border-[#F26E1B]/45'
                  }`}
                >
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 ${done ? 'text-[#0F766E]' : 'text-[#C5CBD6]'}`}
                  />
                  <span className={`text-xs sm:text-sm font-bold ${done ? 'line-through opacity-80' : ''}`}>
                    {isAr ? item.ar : item.en}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-1 gap-3">
          <button
            type="button"
            onClick={onOpenAgenda}
            className="mammies-soft-card rounded-3xl p-5 text-start flex items-center gap-3.5 hover:border-[#6D28D9]/45 transition cursor-pointer"
          >
            <span className="w-12 h-12 rounded-2xl bg-[#F4F0FC] dark:bg-violet-500/15 text-[#6D28D9] flex items-center justify-center shrink-0">
              <NotebookPen className="w-6 h-6" />
            </span>
            <div className="space-y-0.5">
              <div className="text-sm font-black text-[#181B22] dark:text-white">
                {isAr ? 'أجندة ومذكرة الأسرة' : 'Family Agenda'}
              </div>
              <div className="text-xs text-[#647082] dark:text-neutral-400">
                {isAr ? 'سجّلي ملاحظات كل طفل وذكرياتكم اليومية' : 'Notes & memories per child'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenQuran}
            className="mammies-soft-card rounded-3xl p-5 text-start flex items-center gap-3.5 hover:border-[#0369A1]/45 transition cursor-pointer"
          >
            <span className="w-12 h-12 rounded-2xl bg-[#EEF6FB] dark:bg-sky-500/15 text-[#0369A1] flex items-center justify-center shrink-0">
              <BookOpen className="w-6 h-6" />
            </span>
            <div className="space-y-0.5">
              <div className="text-sm font-black text-[#181B22] dark:text-white">
                {isAr ? 'القرآن الكريم للأطفال' : 'Kids Quran'}
              </div>
              <div className="text-xs text-[#647082] dark:text-neutral-400">
                {isAr ? 'تلاوة صوتية هادئة وترديد للسور القصيرة' : 'Audio recitation & repetition'}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Category Filter + Daily Library */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all' as const, ar: 'الكل', en: 'All' },
            { id: 'parenting' as const, ar: 'تربية هادئة', en: 'Parenting' },
            { id: 'routine' as const, ar: 'تنظيم اليوم', en: 'Routine' },
            { id: 'wellbeing' as const, ar: 'راحة الأم', en: 'Wellbeing' },
            { id: 'family' as const, ar: 'دفء الأسرة', en: 'Family' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`min-h-[38px] px-4 rounded-full text-xs font-black transition cursor-pointer border ${
                category === c.id
                  ? 'orange-luxury-accent border-transparent text-white'
                  : 'bg-white dark:bg-[#17191E] border-[#E8ECF2] dark:border-white/10 text-[#525B6B] dark:text-neutral-300 hover:border-[#F26E1B]/45'
              }`}
            >
              {isAr ? c.ar : c.en}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((card) => (
            <article key={card.id} className="mammies-soft-card rounded-3xl p-5 space-y-2.5">
              <div className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-black ${card.bgClass} ${card.textClass}`}>
                {isAr ? card.catLabelAr : card.catLabelEn}
              </div>
              <h3 className="text-sm sm:text-base font-black text-[#181B22] dark:text-white leading-snug">
                {isAr ? card.titleAr : card.titleEn}
              </h3>
              <p className="text-xs sm:text-sm text-[#525B6B] dark:text-neutral-300 leading-relaxed">
                {isAr ? card.bodyAr : card.bodyEn}
              </p>
              <div className="pt-2 border-t border-[#ECEEF3] dark:border-white/8 text-[11px] font-bold text-[#647082] dark:text-neutral-400">
                {isAr ? card.tipAr : card.tipEn}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
