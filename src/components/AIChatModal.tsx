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
  ShieldCheck,
  Heart,
} from 'lucide-react';
import { Language, Theme } from '../utils/translations';

export type ConsultantType = 'mariam' | 'salma';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  time: string;
  consultant?: ConsultantType;
}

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

  useEffect(() => {
    if (isOpen && initialConsultant) {
      setActiveConsultant(initialConsultant);
    }
  }, [isOpen, initialConsultant]);

  const getWelcomeText = (consultant: ConsultantType, lang: Language) => {
    if (consultant === 'salma') {
      if (lang === 'en') {
        return `Welcome, dear Mama 🌸\n\nI am **Ms. Salma**, a smart AI assistant for family & parenting support at Mammies *(for general guidance only, not a replacement for a licensed specialist)*.\n\nI can help you explore ideas for:\n• 🤝 **Shielding children's hearts from household tension**\n• ⚖️ **Fairness between siblings & reducing jealousy**\n• 🏫 **Handling school bullying & building confidence**\n• 🌸 **Managing maternal stress & daily burnout**\n• 📱 **Healthy boundaries & communication with teens**\n\nWhat family or parenting question is on your mind today?`;
      }
      return `أهلاً بكِ يا ماما العزيزة 🌸\n\nأنا **أ. سلمى**، مساعد ذكي للإرشاد الأسري والتربوي في تطبيق ماميز *(للتوجيه العام والمساعدة فقط، ولا يغني عن استشارة المختص عند الحاجة)*.\n\nيمكنني مساعدتكِ بأفكار عملية حول:\n• 🤝 **احتواء الخلافات الأسرية وحماية نفسية الأبناء من التوتر**\n• ⚖️ **العدالة بين الأبناء وتقليل الغيرة**\n• 🏫 **التعامل مع التنمر المدرسي ودعم الثقة بالنفس**\n• 🌸 **تخفيف الضغط اليومي عن الأم والوقاية من الإرهاق**\n• 📱 **الحوار الهادئ وبناء الثقة مع الأبناء في سن المراهقة**\n\nما الموضوع الأسري الذي تودين الاستفسار عنه اليوم؟ ❤️`;
    }

    if (lang === 'en') {
      return `Welcome to Mammies Smart Assistant 🌸\n\nI am **Dr. Mariam**, a smart AI assistant for general pediatric information and positive parenting *(for informational & educational guidance only — never a substitute for an in-person doctor or medical diagnosis)*.\n\nAsk me about:\n• 🛑 **Stubbornness, boundaries & calm communication**\n• 🤼 **Sibling rivalry & sharing routines**\n• 📚 **Study focus & homework routines**\n• 📱 **Healthy screen time habits**\n• 🥦 **Picky eating & nutrition ideas**\n• 🌡️ **General guidance on fever, vaccines & infant care**\n\nHow can I assist you today?`;
    }
    return `أهلاً بكِ يا ماما في المساعد الذكي لتطبيق ماميز 🌸\n\nأنا **د. مريم**، مساعد ذكي للمعلومات التربوية والصحية العامة لرعاية الأم والأسرة *(للمعلومات والإرشاد العام فقط، ولا يغني أبداً عن زيارة الطبيب المختص أو التشخيص الطبي المباشر)*.\n\nيمكنكِ سؤالي حول:\n• 🛑 **التعامل الإيجابي مع العناد وبناء القواعد**\n• 🤼 **تقليل شجار الأخوات والغيرة في البيت**\n• 📚 **تنظيم وقت المذاكرة والواجبات**\n• 📱 **تنظيم وقت الشاشات والموبايل للأبناء**\n• 🥦 **أفكار لتغذية الرضيع والأبناء**\n• 🌡️ **معلومات عامة عن الحرارة، التطعيمات، والنوم**\n\nتفضلي بكتابة استفساركِ وسأساعدكِ بالمعلومات المتاحة! ❤️`;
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

  // Update welcome message when consultant or language switches (if only welcome exists)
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

  // Quick suggestion chips based on active consultant
  const quickPromptsMariam = isAr
    ? [
        { label: 'كيف أتعامل مع العناد الشديد ورفض الكلام؟', emoji: '🛑' },
        { label: 'حل شجار الأخوات والغيرة في البيت', emoji: '🤼' },
        { label: 'طفلي يماطل في الواجبات والمذاكرة لساعات', emoji: '📚' },
        { label: 'إدمان الموبايل والغضب عند قفل الشاشة', emoji: '📱' },
        { label: 'حرارة طفلي 38.5 ماذا أفعل فوراً؟', emoji: '🌡️' },
        { label: 'عناد وعصبية المراهق وغلق باب الغرفة', emoji: '🎧' },
      ]
    : [
        { label: 'How to handle toddler stubbornness & "No"?', emoji: '🛑' },
        { label: 'Stopping constant sibling fighting & jealousy', emoji: '🤼' },
        { label: 'Ending homework battles & procrastination', emoji: '📚' },
        { label: 'Taming screen time & phone addiction', emoji: '📱' },
        { label: 'My child has a 38.5°C fever, what to do?', emoji: '🌡️' },
        { label: 'Handling teen attitude & respect boundaries', emoji: '🎧' },
      ];

  const quickPromptsSalma = isAr
    ? [
        { label: 'كيف أحمي أطفالي من التأثر بالخلافات في البيت؟', emoji: '🕊️' },
        { label: 'أشعر أن طفلي الكبير يشعر بالتفرقة بعد المولود', emoji: '⚖️' },
        { label: 'طفلي يتعرض للتنمر في المدرسة ويعود حزيناً', emoji: '🏫' },
        { label: 'أنا منهكة ومضغوطة جداً ومفيش وقت لنفسي (Burnout)', emoji: '🌸' },
        { label: 'ابني انطوائي وخجول ولا يملك أصدقاء', emoji: '🤝' },
        { label: 'ابنتي المراهقة متأثرة بأصحابها ولا تسمع كلامي', emoji: '💬' },
      ]
    : [
        { label: 'How to shield kids from household tension & stress?', emoji: '🕊️' },
        { label: 'Firstborn feels neglected after having a new baby', emoji: '⚖️' },
        { label: 'My child is being bullied at school & feels isolated', emoji: '🏫' },
        { label: 'I feel completely overwhelmed & burnt out as a mom', emoji: '🌸' },
        { label: 'My child is very shy and struggles to make friends', emoji: '🤝' },
        { label: 'Teen influenced by peer pressure & pulling away', emoji: '💬' },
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

  // Handle initial message trigger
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

    // Knowledge base for pediatric/behavioral (Dr. Mariam)
    const pediatricAndBehaviorAnswers: Record<string, string> = {
      عناد: `🛑 **الخطة التربوية للتعامل مع العناد بدون صراخ:**\n1. **افهمي السبب:** العناد ليس قلة أدب بل إثبات ذات ورغبة في الشعور بالسيطرة.\n2. **قاعدة الاختيارات الثنائية:** لا تقولي "البس هدومك"، بل قولي "تحب تلبس التيشيرت الأزرق ولا الأحمر؟".\n3. **التحذير المسبق:** امنحي تنبيهاً قبل إنهاء أي نشاط بـ 3 دقائق ("كمان 3 دقائق هنقفل الألعاب ونتغدى").\n✨ **العبارة السحرية:** "أنا فاهمة زعلك يا حبيبي، بس ده ميعاد الأكل، تحب تمسك إيدي اليمين ولا الشمال وإحنا رايحين السفرة؟"`,
      stubborn: `🛑 **Calm Positive Parenting for Stubbornness:**\n1. **Understand the root:** Saying "no" is an exercise of autonomy, not disrespect.\n2. **The 2-Choice Rule:** Replace direct orders with limited options: "Do you want the blue or red shirt?".\n3. **Transition Warnings:** Give a 3-minute notice before changing activities.\n✨ **Magic Script:** "I understand you are frustrated. It is time for dinner now. Would you like to hold my right hand or left hand to the table?"`,
      شجار: `🤼 **إيقاف شجار الأخوات والغيرة في المنزل:**\n1. **توقفي عن دور القاضي:** لا تسألي "مين اللي بدأ؟" لأن ذلك يغذي الغيرة ولعب دور الضحية.\n2. **افصلي بهدوء:** "أنتم الاتنين متعصبين، كل واحد يقعد في مكان هادي دقيقتين لحد ما نهدى".\n3. **عزل اللعبة:** اللعبة المتنازع عليها توضع في صندوق "الاستراحة" لمدة نصف ساعة حتى يتفقا على المشاركة بالدور.\n⚠️ **تجنبي المقارنة نهائياً:** المقارنة بين الإخوة تزرع الحقد وتدمر ثقة الطفل بنفسه.`,
      اخوات: `🤼 **علاج غيرة وشجار الإخوة:**\n- خصصي 15 دقيقة يومياً منفردة لكل طفل بمفرده مع ماما بدون وجود إخوته (One-on-One Time).\n- مدح التعاون والمشاركة فور حدوثها: "عجبني جداً لما شاركت اللعبة مع أختك!".`,
      sibling: `🤼 **Stopping Sibling Rivalry & Fights:**\n1. **Don't play judge:** Avoid "Who started it?" as it fuels victim mindset.\n2. **Separate calmly:** "Both of you are upset. Let’s take 2 calm minutes apart."\n3. **Toy timeout:** The disputed toy goes away until both siblings propose a fair sharing agreement.\n⚠️ **Never compare siblings:** Comparison destroys self-esteem and fuels resentment.`,
      واجب: `📚 **التغلب على مماطلة الواجبات المدرسية:**\n1. **تقسيم المهام (سبرنت 15 دقيقة):** قولي له: "هنقعد نخلص صفحة الحساب دي في 15 دقيقة فقط وبعدها استراحة فاكهة".\n2. **روتين ثابت للمكتب:** نفس المكان ونفس التوقيت يومياً بعد سناك واستراحة خفيفة.\n3. **لا تقفي فوق رأسه:** كوني متاحة للمساعدة عند طلبه بدلاً من المراقبة الصارمة والانتقاد المستمر.`,
      مدرسة: `🎒 **حل مشكلات المدرسة والرفض الصباحي:**\n- تحضير الملابس والشنطة من المساء لتفادي توتر الصباح.\n- استمعي لمخاوفه: هل يواجه صعوبة في مادة معينة أو مشكلة مع زميل؟`,
      homework: `📚 **Tackling Homework Procrastination:**\n1. **15-Minute Sprints:** Set a timer for 15 minutes of focused work followed by a 5-minute stretch/snack break.\n2. **Fixed Routine:** Homework happens at the exact same desk and time daily.\n3. **Step back:** Be available for questions rather than hovering and criticizing every mistake.`,
      موبايل: `📱 **السيطرة على إدمان الموبايل والتابلت:**\n1. **عقد الشاشات المكتوب:** ساعة واحدة يومياً بعد انتهاء الواجبات والأنشطة.\n2. **المؤقت الصوتي:** ضعي منبهاً، ليصبح المنبه هو من ينهي الوقت وليس صوت الأم.\n3. **بديل جاهز ممتع:** جهزي لعبة ليجو، تلوين، أو خروج للدراجة فور انتهاء وقت الشاشة لتجنب نوبة الفراغ.\n⚠️ لا تسحبي الموبايل فجأة من يده بعنف، هذا يسبب انفجاراً عصبياً حاداً.`,
      شاش: `📱 **تنظيم وقت الشاشات والألعاب الإلكترونية:**\n- لا شاشات قبل النوم بساعة على الأقل لحماية إفراز هرمون الميلاتونين المسؤول عن النوم العميق.\n- التزمي بعدم وجود شاشات على مائدة الطعام لجميع أفراد الأسرة.`,
      screen: `📱 **Managing Screen Time & Smartphone Tantrums:**\n1. **Written Agreement:** 1 hour daily after homework is done.\n2. **Use a timer:** The alarm bell announces time is up, not mom’s voice.\n3. **Engaging Bridge Activity:** Have Lego, drawing, or outdoor play ready right when screens turn off.`,
      غضب: `⚡ **إدارة نوبات الغضب والصراخ (Tantrums):**\n1. **اصمتي وتنفسي:** لا تناقشي ولا تعاقبي أثناء ذروة النوبة، فالعقل العاطفي للطفل مغلق تماماً.\n2. **الأمان الجسدي:** اجلسي قربه بهدوء وتأكدي أنه لن يؤذي نفسه.\n3. **بعد الهدوء:** حضن دافئ وتسمية للمشاعر: "أنا عارفة إنك كنت زعلان عشان مخدتش الحلوى.. بس الصراخ مش بيغير القواعد".`,
      صراخ: `⚡ **التعامل مع صراخ الطفل في الأماكن العامة:**\n- احمليه بهدوء وانتقلي لمكان هادئ أو للسيارة.\n- إياكِ والاستسلام وشراء ما يريده لتسكتيه؛ هذا يعلمه أن الصراخ وسيلة ابتزاز ناجحة.`,
      tantrum: `⚡ **Handling Meltdowns & Temper Tantrums:**\n1. **Stay calm and quiet:** Reasoning with an overwhelmed child during peak meltdown is impossible.\n2. **Keep them safe:** Sit quietly nearby without physical aggression.\n3. **Post-calm debrief:** Offer a warm hug and label the emotion: "You were angry because we couldn't buy that toy. Screaming does not change the rules, but I love you."`,
      مراهق: `🎧 **التعامل مع عصبية وتغير مزاج المراهق (11 - 15 سنة):**\n1. **افصلي النبرة عن المضمون:** "أنا حابة أسمع رأيك، بس مش بالنبرة الحادة دي".\n2. **احترمي خصوصيته:** لا تتجسسي على هاتفه أو أشيائه لأن التجسس يدمر حبل الثقة تماماً.\n3. **علاقة صداقة بدون تحقيق:** شاركيه اهتماماته (أغاني، ألعاب، رياضة) بدون وعظ مستمر.\n✨ **العبارة السحرية:** "أنا في ضهرك دايماً، ولما تحب تتكلم في أي وقت هتلاقيني جنبك وبدون لوم."`,
      teen: `🎧 **Handling Teen Attitude & Mood Swings (Ages 11-15):**\n1. **Separate tone from message:** "I want to hear your perspective, but not in a disrespectful tone."\n2. **Respect privacy:** Avoid snooping on chats or diaries; snooping destroys trust.\n3. **Connection over lecture:** Bond over their interests (sports, games, music) without preaching.`,
      حرارة: `🌡️ **إرشادات التعامل مع ارتفاع حرارة الرضيع والطفل:**\n1. **القياس الدقيق:** قيسي الحرارة بمقياس حرارة رقمي عن طريق الشرج (للرضع) أو الأذن/تحت الإبط.\n2. **الكمادات:** استخدمي ماء فاتر (ماء الصنبور العادي) على الرقبة وتحت الإبطين. **تجنبي تماماً الماء المثلج أو الكحول**.\n3. **الملابس والسوائل:** خففي ملابس الطفل لطبقة قطنية واحدة وقدمي سوائل لمنع الجفاف.\n4. **خافض الحرارة المعتمد:** باراسيتامول حسب الوزن والجرعة الطبية.\n⚠️ **طوارئ فوراً:** حرارة 38°C فأكثر لرضيع أقل من 3 أشهر، أو إذا رافقتها تشنجات أو صعوبة تنفس.`,
      fever: `🌡️ **Child & Infant Fever Guidelines:**\n1. **Accurate Measurement:** Digital rectal (infants) or ear/armpit thermometer.\n2. **Lukewarm Compresses:** Tap water compresses on neck and armpits. Never use ice or alcohol.\n3. **Hydration & Light Clothing:** One lightweight cotton layer and frequent fluids to avoid dehydration.\n4. **Antipyretic:** Weight-appropriate pediatric paracetamol.\n⚠️ **Immediate ER:** Fever in infants under 3 months, seizures, lethargy, or breathing difficulty.`,
      تطعيم: `💉 **التعامل مع أعراض ما بعد التطعيم:**\n- كمادات ماء بارد خفيفة مكان الحقنة في أول 24 ساعة.\n- إعطاء خافض حرارة (باراسيتامول) إذا ارتفعت الحرارة عن 38°C.\n- احتضان الطفل والرضاعة عند الطلب لتسكين الألم.`,
      vaccine: `💉 **Post-Vaccination Side Effect Relief:**\n- Cool compresses at the injection site for the first 24 hours.\n- Pediatric paracetamol if fever rises above 38°C.\n- Skin-to-skin cuddles and on-demand nursing for comfort.`,
      نوم: `😴 **تنظيم نوم الطفل والتخلص من الاستيقاظ الليلي:**\n- روتين ثابت قبل النوم: حمام دافئ، إضاءة خافتة، قصة هادئة.\n- التمييز بين الليل والنهار والالتزام بموعد ثابت للنوم.`,
      sleep: `😴 **Child Sleep Training & Bedtime Routine:**\n- Consistent bedtime routine: warm bath, dim lights, short story.\n- Strict bedroom darkness and screen shutoff 60 mins before bed.`,
    };

    // Specialized knowledge base for Social & Family Specialist (Ms. Salma)
    const socialAndFamilyAnswers: Record<string, string> = {
      تنمر: `🏫 **خطة أ. سلمى المتكاملة للتعامل مع التنمر المدرسي:**\n1. **صدقي طفلكِ بلا لوم:** إياكِ أن تقولي "ليه مردتش عليه؟ أنت ضعيف!" بل قولي: "أنا فخورة إنك حكيت لي، وأنا في ضهرك ومش هسيبك".\n2. **تدريب المحاكاة في البيت (Roleplay):** دربي طفلكِ على النظر في العين بصلابة، ورفع الرأس، وقول عبارة قاطعة بنبرة هادئة: "كلامك ده مش بيهزني، ومسمحلكش تتكلم معايا بالطريقة دي" والابتعاد فوراً.\n3. **التواصل الرسمي الهادئ مع المدرسة:** اطلبي جلسة مع الأخصائي الاجتماعي ومدير المدرسة دون مواجهة أهل المتنمر بشكل شخصي.\n4. **بناء دائرة أمان بديلة:** سجلي طفلك في نشاط رياضي أو فني خارج المدرسة ليكوّن أصدقاء جدد ويستعيد ثقته بنفسه.`,
      bullying: `🏫 **Ms. Salma's Action Plan Against School Bullying:**\n1. **Validate without blame:** Never say "Why didn't you hit back?". Say: "Thank you for telling me. I believe you and we will resolve this together."\n2. **Confidence Roleplaying:** Practice assertive body language at home—eye contact, upright posture, and a firm response: "Stop, I don't accept being spoken to like that."\n3. **Engage School Staff Calmly:** Schedule a private meeting with the school counselor rather than confronting the other parents.\n4. **Build Alternate Support:** Enroll your child in external martial arts, arts, or sports to build an independent circle of true friends.`,

      تفرقة: `⚖️ **إصلاح مشاعر التفرقة والظلم بين الأبناء:**\n1. **العدل لا يعني التماثل:** اشرحي للأبناء: "العدل هو أن يأخذ كل واحد ما يحتاجه (مقاس حذاء مختلف، وقت نوم يناسب عمره)".\n2. **توقفي عن مدح طفل أمام الآخر:** مدح ذكاء أحدهم أو هدوئه يزرع غيرة وحقداً صامتاً. امدحي جهدهم بشكل فردي وخاص.\n3. **كوب الحنان المنفرد:** خصصي 15 دقيقة يومياً لكل طفل بمفرده بدون إخوته (نسميه "وقت الماما الذهبي").\n4. **إياكِ وتحميل الابن الأكبر مسؤولية الصغار:** "أنت الكبير فلازم تستحمل" عبارة تدمر نفسية الطفل الأول وتشعره بعبء غير عادل.`,
      عدالة: `⚖️ **بناء العدالة والإنصاف داخل البيت:**\n- وزعي المهام المنزلية بالتناوب العادل (يوم على فلان ويوم على فلان).\n- استمعي للشكوى باهتمام: "شايف إن ده مش عدل؟ تعالى فهمني إيه اللي حسسك بكده؟" لتفريغ الشحنة السلبية فوراً.`,
      favoritism: `⚖️ **Eliminating Perceived Favoritism & Sibling Bitterness:**\n1. **Equity over Equality:** Explain that fair means giving each child what they developmentally need, not identical things.\n2. **Praise in Private:** Praising one child's grades in front of their struggling sibling fosters deep resentment.\n3. **15 Minutes of Dedicated Mom Time:** Spend 15 minutes of uninterrupted, exclusive attention daily with each child.\n4. **Stop the "You are older" burden:** Forcing the firstborn to always compromise causes emotional withdrawal.`,

      احتراق: `🌸 **روشتة أ. سلمى لإنقاذ الأم من الاحتراق النفسي (Mom Burnout):**\n1. **أسقطي وهم "الأم الخارقة المثالية":** لا يوجد أم مثالية! البيت غير المرتب ليومين أو العشاء السريع لن يدمرا مستقبل أطفالك.\n2. **تفويض المهام بدون تردد:** اطلبي مساعدة الزوج أو العائلة، وقومي بتوزيع مهام بسيطة على الأطفال حسب أعمارهم.\n3. **مساحة الأكسجين الشخصية (20 دقيقة مقدسة):** كوب شاي ساخن، دش دافئ، قراءة أو استرخاء بمفردك بدون أطفال يومياً.\n4. **الذنب المزيف:** تذكري دائماً: "الأم المنهكة لا تستطيع تقديم الحب بصبر.. الاعتناء بنفسكِ ليس أنانية بل رعاية لأطفالكِ".`,
      burnout: `🌸 **Overcoming Maternal Burnout & Overwhelm:**\n1. **Dismantle the "Supermom" Myth:** A messy living room or a quick dinner will not harm your children. Perfection is an illusion.\n2. **Ruthless Delegation:** Delegate chores to your partner and assign age-appropriate responsibilities to the children.\n3. **20 Sacred Daily Minutes:** Recharge uninterrupted with a warm shower, quiet tea, or reading.\n4. **Shed Mom Guilt:** Remember that an emotionally drained mother cannot nurture. Self-care is essential child care.`,
      ارهاق: `🌸 **دعم الأم المنهكة:**\n- نامي مبكراً ولو ليلة واحدة أسبوعياً.\n- تعلمي قول "لا" للالتزامات الاجتماعية الإضافية التي ترهق طاقتكِ.`,

      خلاف: `🕊️ **حماية الأطفال من الخلافات الأسرية والزوجية:**\n1. **ميثاق الغرفة المغلقة:** اتفقا على تأجيل أي نقاش حاد لغرفة النوم المغلقة بعيداً عن سمع ونظر الأطفال.\n2. **إزالة الشعور بالذنب:** الأطفال غالباً يعتقدون أنهم سبب خلاف الوالدين! طمئنيهم دائماً: "ماما وبابا متفقين على حبكم، وأي نقاش بينا هو موضوع كبار وهيتحل".\n3. **عدم استخدام الطفل كجاسوس أو وسيط:** لا تقولي "روح قول لباباك كذا" أو تسألي الطفل عما فعله الطرف الآخر.\n4. **الحفاظ على الروتين اليومي:** استقرار مواعيد الأكل والمدرسة والنوم يمنح الطفل شعوراً بالأمان رغم أي عواصف.`,
      marital: `🕊️ **Shielding Children from Marital & Domestic Tension:**\n1. **Closed-Door Protocol:** Delay heated disagreements until children are asleep or away.\n2. **Absolve Child Guilt:** Children often internalize tension as their own fault. Remind them: "Mom and Dad love you unconditionally, this disagreement is between grown-ups and has nothing to do with you."\n3. **Never Weaponize Children:** Avoid using kids as messengers or asking them to take sides.\n4. **Preserve Predictable Routines:** Consistent meal and bedtime schedules anchor their sense of safety.`,

      انطواء: `🤝 **مساعدة الطفل الخجول والانطوائي على تكوين صداقات:**\n1. **احترمي طبيعته:** الانطوائية ميزة وملاحظة دقيقة وليست عيباً، تجنبي نعت الطفل بـ "الخجول" أمامه.\n2. **خطوة الصديق الواحد (Playdate):** لا تلقي به وسط حفل كبير؛ ادعي زميلاً واحداً هادئاً للمنزل لمدة ساعتين في نشاط محدد (تلوين أو ألعاب تركيب).\n3. **تطوير مهارة مميزة:** التميز في رياضة فردية كالسباحة أو العزف أو الرسم يمنحه تقديراً طبيعياً بين زملائه.\n4. **كسر الجليد:** علميه جملاً بسيطة لبدء الحديث: "تحب نلعب كورة مع بعض؟" أو "الرسمة دي حلوة أوي عملتها إزاي؟".`,
      خجل: `🤝 **علاج خجل الأطفال الشديد في المناسبات:**\n- اسمحي له بالبقاء بجانبكِ في الدقائق الأولى حتى يتأقلم مع المكان دون إجباره على السلام على الجميع فوراً.`,
      shy: `🤝 **Helping a Shy or Socially Anxious Child Thrive:**\n1. **Stop the "Shy" Label:** Labeling fixes identity. Instead say: "He takes his time to feel comfortable."\n2. **The 1-on-1 Playdate:** Invite one kind classmate over for an engaging low-pressure activity like building blocks.\n3. **Spark a Unique Talent:** Mastery in swimming, art, or chess builds authentic self-confidence.\n4. **Script Icebreakers:** Teach simple opening lines: "Can I join your game?" or "I like your shoes!"`,

      مولود: `🧸 **تهيئة الطفل لاستقبال مولود جديد بحب بدون غيرة:**\n1. **أشركيه قبل الولادة:** دعيه يختار لون بطانية البيبي أو يلمس حركة بطنكِ لتنشأ رابطة حب مبكرة.\n2. **هدية من المولود:** جهزي لعبة يحبها الطفل واجعليها "هدية خاصة من أخيه الصغير تقديراً لأنه البطل الأكبر".\n3. **إشراكه في المسؤولية الخفيفة:** "ممكن تجيب حفاضة لأخوك؟ أنت شاطر أوي ومن غيرك مكنتش هعرف أعمل كده".\n4. **حماية وقته الخاص:** لا تجعلي كل حديث البيت متمحوراً حول المولود الجديد، واحرصي على احتضان الطفل الأكبر أمام الضيوف.`,
      baby: `🧸 **Welcoming a New Baby Without Sibling Jealousy:**\n1. **Prenatal Bonding:** Let your child feel baby kicks and help choose baby clothing.\n2. **Gift from the Baby:** Have a thoughtful gift waiting "from the baby" to their amazing big brother/sister.\n3. **Helpful Assistant Role:** Involve them in small baby tasks (holding a towel, fetching a diaper) and shower them with praise.\n4. **Preserve Their Priority:** Hug and greet the older child first when returning home or when guests arrive.`,
    };

    try {
      let botReply = '';

      // Try backend AI route if online
      try {
        const history = messages
          .filter((m) => m.id !== 'welcome')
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

        if (res.ok) {
          const data = await res.json();
          if (data.reply) {
            botReply = data.reply;
          }
        }
      } catch {
        // Fallback to client-side specialized knowledge base
      }

      // Check client-side specialized answers
      if (!botReply) {
        const lower = textToSend.toLowerCase();
        const kb = activeConsultant === 'salma' ? socialAndFamilyAnswers : pediatricAndBehaviorAnswers;

        for (const [key, answer] of Object.entries(kb)) {
          if (lower.includes(key.toLowerCase())) {
            if (activeConsultant === 'salma') {
              botReply = isAr
                ? `أهلاً بكِ يا ماما العزيزة 🌸 معكِ أ. سلمى (الأخصائية الاجتماعية والأسرية):\n\n${answer}\n\n🤝 هل تشعرين بأي ضغط آخر حول هذا الأمر؟ أنا هنا لأسمعكِ وأسندكِ خطوة بخطوة!`
                : `Hello dear Mom 🌸 I am Ms. Salma (Family & Social Specialist):\n\n${answer}\n\n🤝 Would you like further personalized advice on your household dynamic? I am always here for you!`;
            } else {
              botReply = isAr
                ? `أهلاً بكِ يا ماما 🌸 أنا د. مريم (استشارية طب الأطفال والسلوك):\n\n${answer}\n\n🩺 هل تودين معرفة أي تفاصيل إضافية عن طفلكِ؟ أنا معكِ دائماً!`
                : `Hello Mom 🌸 I am Dr. Mariam (Pediatric & Behavioral Consultant):\n\n${answer}\n\n🩺 Would you like further personalized tips for your child? I am always here for you!`;
            }
            break;
          }
        }
      }

      // Check cross-knowledge fallback if not found in current specialist
      if (!botReply) {
        const altKb = activeConsultant === 'salma' ? pediatricAndBehaviorAnswers : socialAndFamilyAnswers;
        const lower = textToSend.toLowerCase();
        for (const [key, answer] of Object.entries(altKb)) {
          if (lower.includes(key.toLowerCase())) {
            const specialistIntro = activeConsultant === 'salma'
              ? (isAr ? '🌸 معكِ أ. سلمى، وبناءً على التنسيق المشترك مع د. مريم، إليكِ الحل المناسب:' : '🌸 Ms. Salma here, coordinated with Dr. Mariam:')
              : (isAr ? '🩺 معكِ د. مريم، وبناءً على التنسيق مع أخصائيتنا الاجتماعية أ. سلمى:' : '🩺 Dr. Mariam here, coordinated with Ms. Salma:');
            botReply = `${specialistIntro}\n\n${answer}`;
            break;
          }
        }
      }

      // Final default reassuring specialized response for any open-ended question
      if (!botReply) {
        if (activeConsultant === 'salma') {
          botReply = isAr
            ? `أهلاً بكِ يا ماما العزيزة 🌸 معكِ أ. سلمى، الأخصائية الاجتماعية والأسرية.\n\nلقد قرأت استفسارك بعناية: "${textToSend}".\n\nمن خبرتي في الإرشاد الأسري ودعم الأمهات، أود أن أشارككِ هذه الرؤية والخطوات العملية:\n1. **احتواء المشاعر أولاً:** دائماً نبدأ بالاستماع الفعّال وإشعار الطفل أو أفراد الأسرة بالقبول والأمان دون إطلاق أحكام.\n2. **التعامل مع جذور المشكلة:** الضغوط اليومية والخلافات غالباً ما تعكس احتياجاً غير ملبى للأمان أو الاهتمام.\n3. **خطة الدعم اليومية:** خصصي وقتاً هادئاً للحوار المفتوح، وتجنبي مقارنة الأبناء أو الصراخ.\n\n🌸 هل تفضلين أن نركز على جانب معين (مثل دعم طفلكِ نفسياً أو تخفيف ضغطكِ الشخصي) لنضع خطة مخصصة لكِ؟`
            : `Hello dear Mom 🌸 Ms. Salma here, Family & Social Specialist.\n\nI carefully read your question: "${textToSend}".\n\nFrom my experience in family guidance and supporting mothers, here is my supportive perspective and action plan:\n1. **Emotional Validation:** Always start with active listening and emotional safety.\n2. **Addressing Root Causes:** Everyday friction often reflects unfulfilled emotional needs.\n3. **Daily Support Routine:** Create a calm space for open communication.\n\n🌸 Would you like us to focus more on supporting your child's emotional wellbeing or managing your own stress?`;
        } else {
          botReply = isAr
            ? `أهلاً بكِ يا ماما 🌸 معكِ د. مريم، استشارية طب الأطفال والسلوك البشري والتربية الإيجابية.\n\nلقد استوعبت استفسارك حول: "${textToSend}".\n\nبناءً على المعايير الطبية والتربوية المعتمدة لرعاية الأبناء، إليكِ التوجيهات الأساسية للتعامل مع هذا الموقف:\n1. **التقييم الشامل:** تأكدي من استقرار الجانب الصحي والبدني للطفل (النوم، التغذية، والحرارة).\n2. **التعامل التربوي الهادئ:** تجنبي ردود الفعل العصبية المفاجئة، واستخدمي القواعد الثابتة مع المرونة في التطبيق.\n3. **المتابعة المستمرة:** إذا لاحظتِ استمرار الأعراض أو صعوبة الموقف، استشيري طبيبك المباشر للفحص العضوي.\n\n🩺 هل يعاني طفلكِ من أي أعراض إضافية أود معرفتها لنحدد بدقة أفضل خطوة تعامل؟`
            : `Hello Mom 🌸 Dr. Mariam here, Pediatric & Behavioral Consultant.\n\nI reviewed your question regarding: "${textToSend}".\n\nBased on child development and pediatric guidelines, here is my professional recommendation:\n1. **Holistic Assessment:** Ensure your child's physical and biological basics are stable (sleep, hydration, nutrition).\n2. **Calm Behavioral Response:** Avoid reactive yelling and maintain calm, consistent boundaries.\n3. **Continuous Monitoring:** If symptoms or behavioral challenges persist, consult your pediatrician directly.\n\n🩺 Are there any additional symptoms or details I should know to give you more tailored advice?`;
        }
      }

      const botMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: botReply,
        time: new Date().toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        consultant: activeConsultant,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error('Chat error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  if (!isOpen && !embedded) return null;

  const isSalma = activeConsultant === 'salma';

  const containerInner = (
    <div
      className={`relative w-full overflow-hidden flex flex-col transition-all duration-300 border ${
        isDark
          ? 'bg-[#1B1917] border-[#2E2A27] text-stone-100'
          : 'bg-white border-stone-200 text-stone-900'
      } ${
        embedded
          ? 'max-w-4xl mx-auto rounded-3xl h-[calc(100vh-14.5rem)] min-h-[520px] max-h-[760px]'
          : `max-w-2xl rounded-2xl shadow-2xl ${isMinimized ? 'h-20' : 'h-[88vh] max-h-[760px]'}`
      }`}
    >
        {/* Top Consultant Switcher Bar */}
        <div
          className={`px-4 py-3 border-b flex items-center justify-between gap-2 transition-colors ${
            isDark
              ? 'bg-[#12100F] border-[#2E2A27]'
              : 'bg-[#FAF8F5] border-stone-200'
          }`}
        >
          <div
            className={`inline-flex items-center gap-1 p-1 rounded-xl border ${
              isDark
                ? 'bg-[#1B1917] border-[#2E2A27]'
                : 'bg-[#F3EFE8] border-stone-200'
            }`}
          >
            <button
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
                onClick={() => setIsMinimized(!isMinimized)}
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition cursor-pointer ${
                  isDark
                    ? 'text-stone-400 hover:text-stone-100 hover:bg-[#24211F]'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/70'
                }`}
                aria-label={isMinimized ? (isAr ? 'تكبير' : 'Maximize') : (isAr ? 'تصغير' : 'Minimize')}
                title={isMinimized ? (isAr ? 'تكبير' : 'Maximize') : (isAr ? 'تصغير' : 'Minimize')}
              >
                {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={onClose}
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition cursor-pointer ${
                  isDark
                    ? 'text-stone-400 hover:text-stone-100 hover:bg-[#24211F]'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/70'
                }`}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                title={isAr ? 'إغلاق' : 'Close'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Consultant Identity Header */}
        <div
          className={`px-4 py-3.5 border-b flex items-center justify-between gap-3 transition-colors ${
            isDark
              ? 'bg-[#1B1917] border-[#2E2A27]'
              : 'bg-white border-stone-200'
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
                      ? 'أ. سلمى | الأخصائية الاجتماعية والأسرية'
                      : 'Ms. Salma | Family & Social Specialist'
                    : isAr
                    ? 'د. مريم | مستشارة ماميز الذكية'
                    : 'Dr. Mariam | Mammies Smart AI'}
                </h3>
                <span
                  className={`text-[11px] font-semibold flex items-center gap-1 ${
                    isSalma
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-[#1D4ED8] dark:text-[#60A5FA]'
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
              <p
                className={`text-xs mt-0.5 truncate ${
                  isDark ? 'text-stone-400' : 'text-stone-600'
                }`}
              >
                {isSalma
                  ? isAr
                    ? 'دعم العلاقات الأسرية • منع التفرقة • علاج التنمر • حماية الأم من الضغوط'
                    : 'Family dynamics, anti-bullying, fairness & maternal burnout prevention'
                  : isAr
                  ? 'حل مشكلات الأطفال والعناد وشجار الإخوة • إرشادات طبية وتربوية موثوقة'
                  : 'Child defiance, tantrums & sibling rivalry • Evidence-based pediatric guidance'}
              </p>
            </div>
          </div>
        </div>

        {!isMinimized && (
          <>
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
                          modelIsSalma ? 'bg-[#0F766E]' : 'bg-[#1D4ED8]'
                        }`}
                      >
                        {modelIsSalma ? (
                          <Users className="w-4 h-4" />
                        ) : (
                          <Stethoscope className="w-4 h-4" />
                        )}
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] sm:max-w-[80%] rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm leading-relaxed ${
                        isModel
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
                        {isModel && m.id !== 'welcome' && (
                          <button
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

            {/* Quick Suggestions */}
            <div
              className={`px-4 py-2.5 border-t overflow-x-auto scrollbar-none transition-colors ${
                isDark
                  ? 'border-[#2E2A27] bg-[#1B1917]'
                  : 'border-stone-200 bg-[#FAF8F5]'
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
                      ? 'موضوعات أسرية:'
                      : 'Family Topics:'
                    : isAr
                    ? 'مشكلات شائعة:'
                    : 'Common Topics:'}
                </span>
                {currentQuickPrompts.map((p, idx) => (
                  <button
                    key={idx}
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
                isDark
                  ? 'border-[#2E2A27] bg-[#1B1917]'
                  : 'border-stone-200 bg-white'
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
                    isSalma
                      ? 'bg-[#0F766E] hover:bg-teal-800'
                      : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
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
                      ? 'إرشادات الأخصائية الاجتماعية للتوجيه الأسري والدعم النفسي لبيئة منزلية هادئة وسعيدة.'
                      : 'Social specialist guidance is for family harmony & maternal emotional wellbeing.'
                    : isAr
                    ? 'إرشادات الذكاء الاصطناعي للتثقيف والتربية الإيجابية، وفي حالات الطوارئ الطبية راجعي الطبيب فوراً.'
                    : 'AI guidance is for educational & parenting support. Consult a physician for acute emergencies.'}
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
