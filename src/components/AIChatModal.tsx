import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  X,
  Send,
  User,
  Stethoscope,
  Users,
  Copy,
  Check,
  AlertCircle,
  Minimize2,
  Maximize2,
  BookOpen,
  Share2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Language, Theme } from '../utils/translations';
import { trackAppEvent } from '../utils/visitorTracking';

export type ConsultantType = 'mariam' | 'salma';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  time: string;
  consultant?: ConsultantType;
  isError?: boolean;
}

interface StaticTipItem {
  id: string;
  consultant: ConsultantType;
  emoji: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
}

const STATIC_PREWRITTEN_TIPS: StaticTipItem[] = [
  {
    id: 'stubbornness',
    consultant: 'mariam',
    emoji: '🛑',
    titleAr: 'التعامل الإيجابي مع العناد وقول "لا"',
    titleEn: 'Calm Parenting for Stubbornness & "No"',
    bodyAr: `1. **افهمي الدافع:** العناد ليس قلة أدب بل محاولة طبيعية لإثبات الذات والشعور بالاستقلالية.\n2. **قاعدة الاختيارات الثنائية:** بدلاً من "البس هدومك حالاً"، قولي: "تحب تلبس التيشيرت الأزرق ولا الأحمر؟".\n3. **التحذير المسبق:** امنحي تنبيهاً قبل إنهاء اللعب بـ 3 دقائق.\n✨ **العبارة السحرية:** "أنا فاهمة إنك زعلان وحابب تكمل لعب، بس جه وقت الأكل.. تحب تمسك إيدي اليمين ولا الشمال وإحنا رايحين السفرة؟"`,
    bodyEn: `1. **Understand the root:** Saying "no" is healthy autonomy development, not disrespect.\n2. **The 2-Choice Rule:** Replace rigid orders with limited options: "Blue or red shirt today?".\n3. **Transition Warnings:** Give a 3-minute heads-up before ending playtime.\n✨ **Magic Script:** "I see you're upset playtime is pausing. Would you like to hold my right hand or left hand to the dinner table?"`,
  },
  {
    id: 'siblings',
    consultant: 'mariam',
    emoji: '🤼',
    titleAr: 'إيقاف شجار الأخوات والغيرة',
    titleEn: 'Stopping Sibling Fights & Rivalry',
    bodyAr: `1. **توقفي عن دور القاضي:** تجنبي سؤال "مين اللي بدأ؟" لأنه يغذي إلقاء اللوم.\n2. **التهدئة أولاً:** افصلي بينهما دقيقتين بهدوء حتى تنخفض حدة الانفعال.\n3. **مؤقت المشاركة:** اللعبة المتنازع عليها تُركن جانباً حتى يتفقا على دور عادل.\n⚠️ **تجنبي المقارنة نهائياً** وخصصي 15 دقيقة يومياً لكل طفل بمفرده.`,
    bodyEn: `1. **Never play judge:** Avoid "Who started it?" as it encourages blaming.\n2. **Calm first:** Separate for a 2-minute cooling pause.\n3. **Fair timer:** Disputed toys pause until both agree on turns.\n⚠️ **Never compare siblings** and protect 15 minutes of 1-on-1 time daily.`,
  },
  {
    id: 'homework',
    consultant: 'mariam',
    emoji: '📚',
    titleAr: 'حل مماطلة الواجبات المدرسية',
    titleEn: 'Ending Homework Procrastination',
    bodyAr: `1. **سبرنت 15 دقيقة:** قسّمي المذاكرة لجلسات قصيرة (15 دقيقة تركيز + 5 دقائق راحة حركية).\n2. **امنحيه اختيار الترتيب:** أي مادة يحب أن يبدأ بها؟\n3. **إبعاد المشتتات:** مكتب مرتب بعيداً عن التلفزيون والموبايل.\n✨ **العبارة السحرية:** "هنعمل تحدي 10 دقايق تخلص فيه المسألتين دول قبل المؤقت ما يرن!"`,
    bodyEn: `1. **15-Minute Sprints:** Short 15-min focus bursts followed by 5-min movement breaks.\n2. **Offer choice:** Let your child pick which subject to tackle first.\n3. **Clear distractions:** Quiet desk away from phones and TV.`,
  },
  {
    id: 'screens',
    consultant: 'mariam',
    emoji: '📱',
    titleAr: 'تنظيم وقت الموبايل والشاشات',
    titleEn: 'Managing Screen Time & Phone Tantrums',
    bodyAr: `1. **اتفاق مسبق واضح:** وقت الشاشة محدد يومياً بعد الواجبات (مثلاً 45 دقيقة).\n2. **المؤقت الخارجي:** صوت المنبه هو من ينهي الوقت وليس الأم.\n3. **بديل جاهز ممتع:** جهزي نشاطاً فورياً (تلوين، مكعبات، كرة) قبل إغلاق الشاشة.\n⚠️ امنعي الشاشات قبل النوم بساعة للحفاظ على جودة النوم.`,
    bodyEn: `1. **Pre-screen agreement:** Clear daily time limit after homework.\n2. **External timer:** Let an alarm signal time's up instead of nagging.\n3. **Bridge activity:** Have a tactile game or drawing ready when screens turn off.`,
  },
  {
    id: 'fever',
    consultant: 'mariam',
    emoji: '🌡️',
    titleAr: 'إرشادات أولية لارتفاع الحرارة عند الأطفال',
    titleEn: 'General Child Fever Care Tips',
    bodyAr: `1. **القياس الدقيق:** استخدام ترمومتر رقمي.\n2. **كمادات ماء فاتر:** على الرقبة وتحت الإبطين (تجنبي الماء المثلج أو الكحول تماماً).\n3. **ترطيب وملابس خفيفة:** طبقة قطنية خفيفة مع رضعات أو سوائل متكررة.\n⚠️ **توجّهي للطوارئ فوراً** إذا كان عمر الرضيع أقل من 3 أشهر وحرارته 38°C فأكثر، أو عند وجود تشنجات أو خمول شديد.`,
    bodyEn: `1. **Accurate digital thermometer** measurement.\n2. **Lukewarm water compresses** on neck and armpits (never ice or alcohol).\n3. **Hydration & light cotton clothing.**\n⚠️ **Seek ER immediately** if infant < 3 months has >= 38°C, lethargy, breathing trouble, or seizures.`,
  },
  {
    id: 'sleep',
    consultant: 'mariam',
    emoji: '😴',
    titleAr: 'روتين نوم الرضيع والطفل',
    titleEn: 'Healthy Infant & Child Sleep Routine',
    bodyAr: `1. **روتين ثابت يومياً:** حمام دافئ، تدليك لطيف، إضاءة خافتة، وقصة قصيرة.\n2. **التمييز بين الليل والنهار:** هدوء وإظلام كامل ليلاً، وإضاءة وتفاعل طبيعي نهاراً.\n3. **بيئة نوم آمنة للرضع:** النوم على الظهر على مرتبة ثابتة بدون وسائد أو ألعاب داخل السرير.`,
    bodyEn: `1. **Consistent routine:** Warm bath, dim lights, quiet story.\n2. **Day vs. night cues:** Dark and quiet at night, bright interactive play during day.\n3. **Safe sleep:** Back to sleep on a firm flat surface with no loose pillows or blankets.`,
  },
  {
    id: 'bullying',
    consultant: 'salma',
    emoji: '🏫',
    titleAr: 'حماية الطفل ودعمه عند التعرض للتنمر',
    titleEn: 'Supporting a Child Facing Bullying',
    bodyAr: `1. **صدّقي طفلكِ بلا لوم:** قولي له "أنا فخورة إنك حكيت لي وأنا في ضهرك".\n2. **تدريب الوقفة الواثقة:** تواصل بصري، نبرة هادئة وحازمة: "لا أقبل هذا الكلام" ثم الابتعاد.\n3. **التنسيق الهادئ مع المدرسة:** تواصلي مع الأخصائي الاجتماعي والإدارة لوضع خطة حماية.`,
    bodyEn: `1. **Validate without blame:** "Thank you for telling me, I am on your side."\n2. **Confidence roleplay:** Firm eye contact and calm boundaries before walking away.\n3. **Work calmly with school staff** on a supervision and safety plan.`,
  },
  {
    id: 'burnout',
    consultant: 'salma',
    emoji: '🌸',
    titleAr: 'التخفيف من إرهاق وضغط الأم اليومي',
    titleEn: 'Preventing Maternal Burnout',
    bodyAr: `1. **اتركي وهم المثالية:** البيت غير المرتب مؤقتاً لن يضر أطفالك.\n2. **فوّضي ما تستطيعين:** أشركي الزوج والأبناء في مهام بسيطة مناسبة لأعمارهم.\n3. **20 دقيقة يومياً لكِ وحدك:** شاي دافئ أو استرخاء هادئ لإعادة شحن طاقتكِ بدون ذنب.`,
    bodyEn: `1. **Release perfectionism:** A messy living room for a day does not harm your kids.\n2. **Delegate daily tasks** to partner and age-appropriate child chores.\n3. **Protect 20 quiet minutes** daily solely for recharging.`,
  },
  {
    id: 'marital_calm',
    consultant: 'salma',
    emoji: '🕊️',
    titleAr: 'حماية نفسية الأطفال من التوتر الأسري',
    titleEn: 'Shielding Kids from Household Tension',
    bodyAr: `1. **ميثاق الغرفة المغلقة:** تأجيل النقاشات الحادة بعيداً عن سمع الأطفال.\n2. **طمْأنة الطفل:** "خلاف الكبار لا علاقة لك به، ونحن نحبك دائماً".\n3. **حفظ الروتين اليومي:** ثبات مواعيد الأكل والنوم والمدرسة يمنحهم أماناً نفسياً.`,
    bodyEn: `1. **Private adult discussions:** Keep heated disagreements away from children.\n2. **Reassure them:** Adult disagreements are never their fault.\n3. **Keep predictable daily routines** for meals, school, and bedtime.`,
  },
];

interface AIChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: Language;
  theme?: Theme;
  initialMessage?: string;
  initialConsultant?: ConsultantType;
  embedded?: boolean;
}

export const AIChatModal: React.FC<AIChatModalProps> = ({
  isOpen,
  onClose,
  language = 'ar',
  theme = 'dark',
  initialMessage = '',
  initialConsultant = 'mariam',
  embedded = false,
}) => {
  const isAr = language === 'ar';
  const isDark = theme === 'dark';

  const [activeConsultant, setActiveConsultant] = useState<ConsultantType>(initialConsultant);
  const [showPrewrittenTips, setShowPrewrittenTips] = useState(false);
  const [expandedTipId, setExpandedTipId] = useState<string | null>(null);
  const [hasUsefulResult, setHasUsefulResult] = useState(false);

  useEffect(() => {
    if (isOpen && initialConsultant) {
      setActiveConsultant(initialConsultant);
    }
  }, [isOpen, initialConsultant]);

  const getWelcomeText = (consultant: ConsultantType, lang: Language) => {
    if (consultant === 'salma') {
      if (lang === 'en') {
        return `Welcome, dear Mama 🌸\n\nI am **Ms. Salma**, a smart AI assistant for family & parenting guidance in **ماميز (Mammies)** *(general guidance only, not a replacement for a licensed specialist)*.\n\nYou can also browse **"Pre-written Tips (Static Guide)"** below anytime without sign-in or internet AI.`;
      }
      return `أهلاً بكِ يا ماما العزيزة 🌸\n\nأنا **أ. سلمى**، المساعد الذكي للإرشاد الأسري والتربوي في تطبيق **ماميز (Mammies)** *(للتوجيه العام فقط، ولا يغني عن المختص)*.\n\nيمكنكِ كتابة سؤالكِ هنا أو تصفّح **"نصائح جاهزة مكتوبة مسبقًا (لا تعتمد على الذكاء الاصطناعي)"** بالأسفل في أي وقت وبدون تسجيل دخول.`;
    }

    if (lang === 'en') {
      return `Welcome to **ماميز (Mammies)** Smart Assistant 🌸\n\nI am **Dr. Mariam**, an AI guidance assistant for general pediatric education and positive parenting *(never a substitute for a licensed doctor)*.\n\nAsk your question below or open **"Pre-written Tips (Static Guide)"** anytime without sign-in.`;
    }
    return `أهلاً بكِ يا ماما في المساعد الذكي لتطبيق **ماميز (Mammies)** 🌸\n\nأنا **د. مريم**، مساعد ذكي للمعلومات التربوية والصحية العامة *(للتثقيف العام فقط، ولا يغني عن زيارة الطبيب المختص)*.\n\nتفضلي بكتابة استفساركِ أو تصفّح **"نصائح جاهزة مكتوبة مسبقًا (لا تعتمد على الذكاء الاصطناعي)"** بالأسفل مباشرة وبدون تسجيل دخول.`;
  };

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: getWelcomeText(initialConsultant, language),
      time: 'الآن',
      consultant: initialConsultant,
    },
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length <= 1) {
        return [
          {
            id: 'welcome',
            role: 'model',
            text: getWelcomeText(activeConsultant, language),
            time: 'الآن',
            consultant: activeConsultant,
          },
        ];
      }
      return prev;
    });
  }, [language, activeConsultant]);

  const quickPromptsMariam = isAr
    ? [
        { label: 'كيف أتعامل مع العناد الشديد ورفض الكلام؟', emoji: '🛑' },
        { label: 'حل شجار الأخوات والغيرة في البيت', emoji: '🤼' },
        { label: 'طفلي يماطل في الواجبات والمذاكرة لساعات', emoji: '📚' },
        { label: 'إدمان الموبايل والغضب عند قفل الشاشة', emoji: '📱' },
        { label: 'حرارة طفلي 38.5 ماذا أفعل فوراً؟', emoji: '🌡️' },
      ]
    : [
        { label: 'How to handle toddler stubbornness & "No"?', emoji: '🛑' },
        { label: 'Stopping constant sibling fighting & jealousy', emoji: '🤼' },
        { label: 'Ending homework battles & procrastination', emoji: '📚' },
        { label: 'Taming screen time & phone addiction', emoji: '📱' },
        { label: 'My child has a 38.5°C fever, what to do?', emoji: '🌡️' },
      ];

  const quickPromptsSalma = isAr
    ? [
        { label: 'كيف أحمي أطفالي من التأثر بالخلافات في البيت؟', emoji: '🕊️' },
        { label: 'أشعر أن طفلي الكبير يشعر بالتفرقة بعد المولود', emoji: '⚖️' },
        { label: 'طفلي يتعرض للتنمر في المدرسة ويعود حزيناً', emoji: '🏫' },
        { label: 'أنا منهكة ومضغوطة جداً ومفيش وقت لنفسي', emoji: '🌸' },
      ]
    : [
        { label: 'How to shield kids from household tension?', emoji: '🕊️' },
        { label: 'Firstborn feels neglected after a new baby', emoji: '⚖️' },
        { label: 'My child is being bullied at school', emoji: '🏫' },
        { label: 'I feel overwhelmed & burnt out as a mom', emoji: '🌸' },
      ];

  const currentQuickPrompts = activeConsultant === 'salma' ? quickPromptsSalma : quickPromptsMariam;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && !isMinimized && messages.length > 1) {
      scrollToBottom();
    }
  }, [messages, isOpen, isMinimized]);

  useEffect(() => {
    if (isOpen && initialMessage) {
      handleSend(initialMessage);
    }
  }, [isOpen, initialMessage]);

  const handleSend = async (messageText?: string) => {
    const textToSend = (messageText || input).trim();
    if (!textToSend || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: textToSend,
      time: new Date().toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    void trackAppEvent('ai_message_sent', activeConsultant);

    try {
      const history = messages
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .map((m) => ({
          role: m.role,
          text: m.text,
        }));

      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history,
          language,
          consultant: activeConsultant,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };

      if (!res.ok || !data.reply || !data.reply.trim()) {
        const errorNotice = isAr
          ? data.error || 'المساعد غير متاح الآن، حاولي لاحقًا'
          : 'Assistant is currently unavailable, please try again later.';

        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'model',
            text: errorNotice,
            time: new Date().toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
              hour: '2-digit',
              minute: '2-digit',
            }),
            consultant: activeConsultant,
            isError: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply!.trim(),
          time: new Date().toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          consultant: activeConsultant,
        },
      ]);
      setHasUsefulResult(true);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: isAr
            ? 'المساعد غير متاح الآن، حاولي لاحقًا'
            : 'Assistant is currently unavailable, please try again later.',
          time: new Date().toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          consultant: activeConsultant,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleTogglePrewrittenTip = (tipId: string) => {
    const next = expandedTipId === tipId ? null : tipId;
    setExpandedTipId(next);
    if (next) {
      setHasUsefulResult(true);
    }
  };

  if (!isOpen && !embedded) return null;

  const isSalma = activeConsultant === 'salma';
  const filteredStaticTips = STATIC_PREWRITTEN_TIPS.filter(
    (tip) => tip.consultant === activeConsultant
  );
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    isAr
      ? 'جربت نصائح تطبيق ماميز (Mammies) للتربية الإيجابية ورعاية الأطفال واستفدت منها جداً 🌸 جربيه مجاناً من هنا: https://mammies-4iq7.vercel.app'
      : 'I found helpful parenting & child care guidance on ماميز (Mammies) 🌸 Try it for free: https://mammies-4iq7.vercel.app'
  )}`;

  const containerInner = (
    <div
      className={`relative w-full overflow-hidden flex flex-col transition-all duration-300 border ${
        isDark
          ? 'bg-[#1B1917] border-[#2E2A27] text-stone-100'
          : 'bg-white border-stone-200 text-stone-900'
      } ${
        embedded
          ? 'max-w-4xl mx-auto rounded-3xl h-[calc(100vh-14.5rem)] min-h-[540px] max-h-[820px]'
          : `max-w-2xl rounded-2xl shadow-2xl ${isMinimized ? 'h-20' : 'h-[88vh] max-h-[820px]'}`
      }`}
    >
      {/* Top Consultant Switcher Bar */}
      <div
        className={`px-4 py-3 border-b flex items-center justify-between gap-2 transition-colors ${
          isDark ? 'bg-[#12100F] border-[#2E2A27]' : 'bg-[#FAF8F5] border-stone-200'
        }`}
      >
        <div
          className={`inline-flex items-center gap-1 p-1 rounded-xl border ${
            isDark ? 'bg-[#1B1917] border-[#2E2A27]' : 'bg-[#F3EFE8] border-stone-200'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveConsultant('mariam')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg font-bold text-xs transition flex items-center gap-1.5 cursor-pointer ${
              !isSalma
                ? 'bg-[#1D4ED8] text-white shadow-sm'
                : isDark
                ? 'text-stone-400 hover:text-stone-100'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>{isAr ? 'د. مريم (طبي وتربوي)' : 'Dr. Mariam (Pediatric)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveConsultant('salma')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg font-bold text-xs transition flex items-center gap-1.5 cursor-pointer ${
              isSalma
                ? 'bg-[#0F766E] text-white shadow-sm'
                : isDark
                ? 'text-stone-400 hover:text-stone-100'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{isAr ? 'أ. سلمى (اجتماعي وأسري)' : 'Ms. Salma (Social & Family)'}</span>
          </button>
        </div>

        {!embedded && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsMinimized(!isMinimized)}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition cursor-pointer ${
                isDark
                  ? 'text-stone-400 hover:text-stone-100 hover:bg-[#24211F]'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/70'
              }`}
              aria-label={isMinimized ? (isAr ? 'تكبير' : 'Maximize') : (isAr ? 'تصغير' : 'Minimize')}
            >
              {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition cursor-pointer ${
                isDark
                  ? 'text-stone-400 hover:text-stone-100 hover:bg-[#24211F]'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/70'
              }`}
              aria-label={isAr ? 'إغلاق' : 'Close'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Consultant Identity Header */}
      <div
        className={`px-4 py-3.5 border-b flex items-center justify-between gap-3 transition-colors ${
          isDark ? 'bg-[#1B1917] border-[#2E2A27]' : 'bg-white border-stone-200'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
              isSalma
                ? isDark
                  ? 'bg-teal-950/60 border-teal-800/70 text-teal-400'
                  : 'bg-teal-50 border-teal-200 text-[#0F766E]'
                : isDark
                ? 'bg-[#1D4ED8]/15 border-[#1D4ED8]/40 text-[#60A5FA]'
                : 'bg-[#1D4ED8]/10 border-[#1D4ED8]/25 text-[#1D4ED8]'
            }`}
          >
            {isSalma ? <Users className="w-5 h-5" /> : <Stethoscope className="w-5 h-5" />}
          </div>

          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h3
                className={`text-sm sm:text-base font-extrabold truncate ${
                  isDark ? 'text-stone-100' : 'text-stone-900'
                }`}
              >
                {isSalma
                  ? isAr
                    ? 'أ. سلمى | مستشارة ماميز (Mammies)'
                    : 'Ms. Salma | ماميز (Mammies) Guide'
                  : isAr
                  ? 'د. مريم | مستشارة ماميز (Mammies)'
                  : 'Dr. Mariam | ماميز (Mammies) Smart AI'}
              </h3>
              <span
                className={`text-[11px] font-semibold flex items-center gap-1 ${
                  isSalma ? 'text-teal-700 dark:text-teal-400' : 'text-[#1D4ED8] dark:text-[#60A5FA]'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>
                  {isSalma
                    ? isAr
                      ? 'إرشاد أسري'
                      : 'Family Guidance'
                    : isAr
                    ? 'طبي وتربوي'
                    : 'Pediatric AI'}
                </span>
              </span>
            </div>
            <p className={`text-xs mt-0.5 truncate ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
              {isSalma
                ? isAr
                  ? 'دعم العلاقات الأسرية • منع التفرقة • علاج التنمر • حماية الأم من الضغوط'
                  : 'Family harmony, anti-bullying, sibling fairness & mom burnout'
                : isAr
                ? 'حل مشكلات الأطفال والعناد وشجار الإخوة • بدون تسجيل دخول'
                : 'Child defiance, tantrums & sibling rivalry • No login required'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowPrewrittenTips((v) => !v)}
          className={`min-h-[38px] px-3 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
            showPrewrittenTips
              ? 'bg-amber-600 border-amber-500 text-white'
              : isDark
              ? 'bg-[#24211F] border-[#2E2A27] text-amber-300 hover:bg-[#2E2A27]'
              : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>{isAr ? 'النصائح المكتوبة' : 'Pre-written Tips'}</span>
          {showPrewrittenTips ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {!isMinimized && (
        <>
          {/* Explicitly Labeled Pre-written Static Tips Drawer (Not AI) */}
          {showPrewrittenTips && (
            <div
              className={`border-b p-3.5 sm:p-4 max-h-64 overflow-y-auto space-y-2.5 ${
                isDark ? 'bg-[#171412] border-[#2E2A27]' : 'bg-amber-50/60 border-amber-200/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-amber-700 dark:text-amber-300">
                    {isAr
                      ? 'نصائح جاهزة مكتوبة مسبقًا (لا تعتمد على الذكاء الاصطناعي)'
                      : 'Pre-written Parenting Tips (Static Guide — Not AI)'}
                  </h4>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    {isAr
                      ? 'إرشادات ثابتة محررة مسبقًا تعمل فوراً بدون اتصال بالسيرفر أو تسجيل دخول.'
                      : 'Curated static advice available immediately without AI or sign-in.'}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {filteredStaticTips.map((tip) => {
                  const isExpanded = expandedTipId === tip.id;
                  return (
                    <div
                      key={tip.id}
                      className={`rounded-xl border overflow-hidden ${
                        isDark ? 'bg-[#1F1C19] border-[#2E2A27]' : 'bg-white border-stone-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleTogglePrewrittenTip(tip.id)}
                        className="w-full px-3 py-2.5 text-right flex items-center justify-between gap-2 text-xs font-extrabold cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <span className="flex items-center gap-2">
                          <span>{tip.emoji}</span>
                          <span>{isAr ? tip.titleAr : tip.titleEn}</span>
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 shrink-0 text-stone-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 shrink-0 text-stone-400" />
                        )}
                      </button>
                      {isExpanded && (
                        <div className="px-3 pb-3 pt-1 border-t border-stone-100 dark:border-[#2E2A27] text-xs leading-relaxed whitespace-pre-line text-stone-700 dark:text-stone-300">
                          {isAr ? tip.bodyAr : tip.bodyEn}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Messages Area */}
          <div
            className={`flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 ${
              isDark ? 'bg-[#12100F]' : 'bg-[#FAF8F5]'
            }`}
          >
            {messages.map((m) => {
              const isModel = m.role === 'model';
              const modelIsSalma = m.consultant === 'salma';
              return (
                <div
                  key={m.id}
                  className={`flex items-start gap-2.5 sm:gap-3 ${
                    isModel ? 'justify-start' : 'justify-end'
                  }`}
                >
                  {isModel && (
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 mt-0.5 ${
                        m.isError
                          ? 'bg-rose-600'
                          : modelIsSalma
                          ? 'bg-[#0F766E]'
                          : 'bg-[#1D4ED8]'
                      }`}
                    >
                      {m.isError ? (
                        <AlertCircle className="w-4 h-4" />
                      ) : modelIsSalma ? (
                        <Users className="w-4 h-4" />
                      ) : (
                        <Stethoscope className="w-4 h-4" />
                      )}
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] sm:max-w-[80%] rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm leading-relaxed ${
                      m.isError
                        ? 'bg-rose-50 dark:bg-rose-950/35 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                        : isModel
                        ? isDark
                          ? 'bg-[#1B1917] text-stone-100 border border-[#2E2A27]'
                          : 'bg-white text-stone-800 border border-stone-200 shadow-xs'
                        : 'bg-[#1D4ED8] text-white rounded-be-none'
                    }`}
                  >
                    <div className="whitespace-pre-line break-words font-sans">
                      {m.text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
                        part.startsWith('**') && part.endsWith('**') ? (
                          <strong key={idx} className="font-extrabold">
                            {part.slice(2, -2)}
                          </strong>
                        ) : (
                          <React.Fragment key={idx}>{part}</React.Fragment>
                        )
                      )}
                    </div>

                    {m.isError && (
                      <div className="mt-2.5 pt-2 border-t border-rose-200 dark:border-rose-800/70">
                        <button
                          type="button"
                          onClick={() => setShowPrewrittenTips(true)}
                          className="text-[11px] font-extrabold underline text-amber-700 dark:text-amber-300 cursor-pointer flex items-center gap-1"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>
                            {isAr
                              ? 'تصفّحي النصائح الجاهزة المكتوبة مسبقًا (لا تعتمد على الذكاء الاصطناعي)'
                              : 'Open pre-written parenting tips (Static Guide)'}
                          </span>
                        </button>
                      </div>
                    )}

                    <div
                      className={`flex items-center justify-between gap-3 mt-2.5 text-[11px] tabular-nums ${
                        isModel
                          ? isDark
                            ? 'text-stone-400 border-t border-[#2E2A27] pt-2'
                            : 'text-stone-500 border-t border-stone-100 pt-2'
                          : 'text-blue-100'
                      }`}
                    >
                      <span>{m.time}</span>
                      {isModel && m.id !== 'welcome' && !m.isError && (
                        <button
                          type="button"
                          onClick={() => handleCopy(m.text, m.id)}
                          className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] flex items-center gap-1 transition cursor-pointer font-medium"
                        >
                          {copiedId === m.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                              <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{isAr ? 'نسخ الإجابة' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {!isModel && (
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
                        isDark
                          ? 'bg-[#24211F] border-[#2E2A27] text-stone-300'
                          : 'bg-[#F3EFE8] border-stone-200 text-stone-700'
                      }`}
                    >
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 ${
                    isSalma ? 'bg-[#0F766E]' : 'bg-[#1D4ED8]'
                  }`}
                >
                  {isSalma ? <Users className="w-4 h-4" /> : <Stethoscope className="w-4 h-4" />}
                </div>
                <div
                  className={`p-3.5 rounded-2xl border text-xs flex items-center gap-2 ${
                    isDark
                      ? 'bg-[#1B1917] border-[#2E2A27] text-stone-300'
                      : 'bg-white border-stone-200 text-stone-700'
                  }`}
                >
                  <div
                    className={`w-2 h-2 rounded-full animate-bounce ${
                      isSalma ? 'bg-[#0F766E]' : 'bg-[#1D4ED8]'
                    }`}
                  />
                  <div
                    className={`w-2 h-2 rounded-full animate-bounce [animation-delay:0.2s] ${
                      isSalma ? 'bg-[#0F766E]' : 'bg-[#1D4ED8]'
                    }`}
                  />
                  <div
                    className={`w-2 h-2 rounded-full animate-bounce [animation-delay:0.4s] ${
                      isSalma ? 'bg-[#0F766E]' : 'bg-[#1D4ED8]'
                    }`}
                  />
                  <span
                    className={`font-semibold mx-1 ${
                      isSalma ? 'text-teal-700 dark:text-teal-400' : 'text-[#1D4ED8] dark:text-[#60A5FA]'
                    }`}
                  >
                    {isSalma
                      ? isAr
                        ? 'أ. سلمى تكتب التوجيه الأسري والاجتماعي...'
                        : 'Ms. Salma is preparing family guidance...'
                      : isAr
                      ? 'د. مريم تكتب الرد الطبي والتربوي...'
                      : 'Dr. Mariam is formulating guidance...'}
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Share with a Friend Banner (appears after first useful result or tip) */}
          {hasUsefulResult && (
            <div
              className={`px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 ${
                isDark
                  ? 'bg-emerald-950/30 border-emerald-900/50'
                  : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                {isAr
                  ? 'هل استفدتِ من الإجابة أو النصائح؟ شاركي الفائدة مع أم أخرى'
                  : 'Found this helpful? Share it with another mom'}
              </span>
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void trackAppEvent('share_click', 'ai_chat_whatsapp')}
                className="min-h-[36px] px-3.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-black text-xs flex items-center gap-1.5 transition shadow-xs"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'شاركي مع صديقتك' : 'Share with a friend'}</span>
              </a>
            </div>
          )}

          {/* Quick Suggestions */}
          <div
            className={`px-4 py-2.5 border-t overflow-x-auto scrollbar-none transition-colors ${
              isDark ? 'border-[#2E2A27] bg-[#1B1917]' : 'border-stone-200 bg-[#FAF8F5]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-max">
              <span
                className={`text-[11px] font-bold shrink-0 mx-1 ${
                  isDark ? 'text-stone-400' : 'text-stone-600'
                }`}
              >
                {isSalma
                  ? isAr
                    ? 'اسألي الذكاء الاصطناعي:'
                    : 'Ask AI:'
                  : isAr
                  ? 'أسئلة للذكاء الاصطناعي:'
                  : 'Ask AI:'}
              </span>
              {currentQuickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(p.label)}
                  disabled={isLoading}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition shrink-0 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                    isDark
                      ? 'bg-[#24211F] hover:bg-[#2E2A27] text-stone-200 border-[#2E2A27]'
                      : 'bg-white hover:bg-[#F3EFE8] text-stone-700 hover:text-stone-900 border-stone-200'
                  }`}
                >
                  <span>{p.emoji}</span>
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Input Bar */}
          <div
            className={`p-3 sm:p-4 border-t transition-colors ${
              isDark ? 'border-[#2E2A27] bg-[#1B1917]' : 'border-stone-200 bg-white'
            }`}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isSalma
                    ? isAr
                      ? 'اسألي أ. سلمى (تنمر، خلافات أسرية، تفرقة بين الأبناء، إرهاق الأم)...'
                      : 'Ask Ms. Salma (bullying, family tension, sibling fairness, mom burnout)...'
                    : isAr
                    ? 'اسألي د. مريم (عناد، شجار، مذاكرة، حرارة، نوم)...'
                    : 'Ask Dr. Mariam (stubbornness, fights, homework, fever)...'
                }
                disabled={isLoading}
                className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-xl border text-xs sm:text-sm focus:outline-none transition ${
                  isDark
                    ? 'bg-[#12100F] border-[#2E2A27] text-stone-100 placeholder-stone-500 focus:border-[#1D4ED8]'
                    : 'bg-[#FAF8F5] border-stone-300 text-stone-900 placeholder-stone-400 focus:bg-white focus:border-[#1D4ED8]'
                }`}
              />

              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className={`min-h-[44px] px-4 sm:px-5 rounded-xl text-white font-bold text-xs transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0 ${
                  isSalma ? 'bg-[#0F766E] hover:bg-teal-800' : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                }`}
              >
                <Send className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
                <span className="hidden sm:inline">{isAr ? 'إرسال' : 'Send'}</span>
              </button>
            </form>

            {/* Disclaimer */}
            <div
              className={`mt-2.5 text-[11px] text-center flex items-center justify-center gap-1.5 ${
                isDark ? 'text-stone-400' : 'text-stone-500'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>
                {isSalma
                  ? isAr
                    ? 'إرشادات ماميز (Mammies) للتوجيه الأسري العام ولا تغني عن استشارة المختص.'
                    : 'ماميز (Mammies) guidance is educational and not a replacement for a specialist.'
                  : isAr
                  ? 'إرشادات ماميز (Mammies) للتثقيف العام؛ وفي حالات الطوارئ راجعي الطبيب فوراً.'
                  : 'ماميز (Mammies) AI guidance is educational; consult a pediatrician for emergencies.'}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );

  if (embedded) {
    return (
      <section className="py-5 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto" dir={isAr ? 'rtl' : 'ltr'}>
        {containerInner}
      </section>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/75 backdrop-blur-sm animate-in fade-in duration-200"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {containerInner}
    </div>
  );
};
