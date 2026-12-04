export type AgeGroup = 'toddler' | 'school' | 'teen';

export interface ProblemItem {
  id: string;
  ageGroup: AgeGroup;
  titleAr: string;
  titleEn: string;
  categoryAr: string;
  categoryEn: string;
  icon: string;
  psychologyAr: string;
  psychologyEn: string;
  immediateStepsAr: string[];
  immediateStepsEn: string[];
  magicScriptAr: string;
  magicScriptEn: string;
  whatToAvoidAr: string;
  whatToAvoidEn: string;
  drMariamPromptAr: string;
  drMariamPromptEn: string;
}

export const CHILD_PROBLEMS: ProblemItem[] = [
  // 1. براعم (2 - 5 سنوات)
  {
    id: 'stubbornness_toddler',
    ageGroup: 'toddler',
    titleAr: 'العناد الشديد وقول "لا" لكل طلب',
    titleEn: 'Extreme Stubbornness & Saying "No" to Everything',
    categoryAr: 'العناد والاستقلالية',
    categoryEn: 'Defiance & Independence',
    icon: '🛑',
    psychologyAr: 'الطفل في هذا السن يكتشف أن له شخصية مستقلة عن أمه، وقوله "لا" ليس كرهاً لكِ بل إثبات لذاته وتجربة لحدود سيطرته على البيئة المحيطة.',
    psychologyEn: 'At this age, toddlers realize they are separate individuals. Saying "no" is not defiance against you, but their first attempt to exercise autonomy and test boundaries.',
    immediateStepsAr: [
      'استبدلي الأوامر بالاختيارات الثنائية المحددة: بدلاً من "البس هدومك"، قولي "تحب تلبس التيشيرت الأزرق ولا الأحمر؟".',
      'امنحي تحذيراً مسبقاً قبل دقيقتين بدلاً من التوقف المفاجئ ("كمان دقيقتين هنقفل الألعاب ونتغدى").',
      'استخدمي أسلوب المرح واللعب: "مين يوصل للمطبخ قبلي يا بطل؟".',
    ],
    immediateStepsEn: [
      'Replace direct commands with limited choices: instead of "get dressed", say "would you like the blue or red shirt?".',
      'Give a 2-minute transition warning instead of sudden transitions ("in 2 minutes we pack toys and have lunch").',
      'Turn tasks into playful races: "Who can get to the dining table first?".',
    ],
    magicScriptAr: '"أنا شايفاك عاوز تكمل لعب ومش حابب تخرج دلوقتي.. فاهمة زعلك يا حبيبي، بس ميعاد الخروج جه، تحب تمسك إيدي اليمين ولا الشمال وإحنا نازلين؟"',
    magicScriptEn: '"I know you want to keep playing and feel frustrated. I understand, but it is time to go. Do you want to hold my left hand or right hand?"',
    whatToAvoidAr: 'تجنبي الصراخ والضرب أو الدخول في معركة كسر إرادة؛ العناد يزداد بالعناد المقابل.',
    whatToAvoidEn: 'Avoid screaming, physical punishment, or power struggles; stubbornness escalates with confrontation.',
    drMariamPromptAr: 'طفلي عمره 3 سنوات عنيد جداً ويرفض سماع الكلام ويقول لا لكل شيء، كيف أتعامل معه بالتربية الإيجابية؟',
    drMariamPromptEn: 'My 3-year-old child is extremely stubborn and refuses to listen, saying no to everything. How do I handle this with positive parenting?',
  },
  {
    id: 'food_refusal_toddler',
    ageGroup: 'toddler',
    titleAr: 'رفض الطعام والأكل الانتقائي وصعوبة التغذية',
    titleEn: 'Picky Eating & Mealtime Food Refusal',
    categoryAr: 'التغذية والشهية',
    categoryEn: 'Nutrition & Picky Eating',
    icon: '🥦',
    psychologyAr: 'معدة الطفل صغيرة، ومعدل نموه يتباطأ بعد السنة الأولى، كما أن فرض الأكل يحول الوجبة إلى معركة سيطرة يرفضها الطفل ليثبت استقلاليته.',
    psychologyEn: 'Toddler growth slows after year one and stomach size is small. Forcing food turns meals into a power struggle where refusing is their only lever of control.',
    immediateStepsAr: [
      'قاعدة تقسيم المسؤوليات (Division of Responsibility): الأم مسؤولة عما يقدم ومتى، والطفل مسؤول عن هل يأكل وكم يأكل.',
      'قدمي صنفاً واحداً مفضلاً ومضموناً بجانب الصنف الجديد في الطبق بدون ضغط.',
      'أوقفي العصائر والحلويات والسناكس قبل الوجبة الرئيسية بساعتين على الأقل.',
    ],
    immediateStepsEn: [
      'Division of Responsibility: You decide what and when to serve; your child decides whether and how much to eat.',
      'Always include at least one safe/familiar food alongside new dishes without pressure.',
      'Stop snacks, juice, and sweets at least 2 hours before main meals.',
    ],
    magicScriptAr: '"طبقك فيه الأكل الصحي الجميل.. لو شبعت تقدر تسيب الطبق، ومش هيكون فيه حلويات لحد ميعاد الوجبة الجاية عشان بطنك تكون مرتاحة."',
    magicScriptEn: '"Your plate has healthy food. If your tummy is full you can leave it, but there will be no snacks until the next meal so your belly stays comfortable."',
    whatToAvoidAr: 'تجنبي الجري وراء الطفل بالملعقة، أو استخدام الشاشات والموبايل أثناء الأكل لإجباره على البلع.',
    whatToAvoidEn: 'Avoid chasing your child with a spoon or using screens/phones to distract them into eating.',
    drMariamPromptAr: 'طفلي يرفض تناول الخضار والأكل الصحي تماماً ويريد فقط الحلويات والمقرمشات، ما هو الحل الطبي والتربوي؟',
    drMariamPromptEn: 'My toddler refuses vegetables and healthy meals, only craving sweets. What is the pediatric and psychological solution?',
  },
  {
    id: 'tantrums_toddler',
    ageGroup: 'toddler',
    titleAr: 'نوبات الغضب والصراخ والارتماء على الأرض',
    titleEn: 'Temper Tantrums, Screaming & Floor Flailing',
    categoryAr: 'إدارة الغضب والمشاعر',
    categoryEn: 'Emotional Regulation',
    icon: '⚡',
    psychologyAr: 'الفص الجبهي في دماغ الطفل المسؤول عن ضبط المشاعر لم يكتمل نموه بعد. عندما يغمره الغضب أو الإحباط لا يملك الكلمات للتعبير فينفجر جسدياً.',
    psychologyEn: 'The prefrontal cortex responsible for emotional regulation is immature. When overwhelmed by frustration, they lack words and melt down physically.',
    immediateStepsAr: [
      'حافظي على هدوئك وصمتك تماماً؛ لا تناقشي ولا تعاقبي أثناء نوبة الغضب.',
      'تأكدي من أمان الطفل حتى لا يؤذي نفسه أو يكسر شيئاً، واجلسي بجانبه بهدوء.',
      'بعد أن يهدأ تنفسه تماماً، قدمي له حضناً دافئاً ثم سمّي شعوره ("أنت كنت زعلان عشان مخدتش اللعبة").',
    ],
    immediateStepsEn: [
      'Stay completely calm and quiet; never lecture or punish during active meltdown peak.',
      'Ensure physical safety so they don’t hurt themselves, sitting quietly nearby.',
      'Once breathing slows, offer a warm hug and label the emotion ("You felt sad because we could not buy the toy").',
    ],
    magicScriptAr: '"أنا جنبك وسامعاك ومش هسيبك، لما تهدى هنحضن بعض ونتكلم بهدوء."',
    magicScriptEn: '"I am right here with you and you are safe. When you are ready, we will hug and talk calmly."',
    whatToAvoidAr: 'تجنبي الاستسلام لطلبه أثناء الصراخ (لأن ذلك يعلمه أن الصراخ هو الطريقة للحصول على ما يريد)، وتجنبي الصراخ في وجهه.',
    whatToAvoidEn: 'Never cave in to their demands while screaming, and never yell back at an overwhelmed child.',
    drMariamPromptAr: 'طفلي يرمي نفسه على الأرض ويصرخ بشدة في السوبرماركت عندما أرفض شراء حلوى، كيف أتصرف فوراً؟',
    drMariamPromptEn: 'My toddler throws massive tantrums on the supermarket floor when I refuse a toy. What is the immediate correct response?',
  },

  // 2. أطفال المدارس (6 - 10 سنوات)
  {
    id: 'sibling_fighting_school',
    ageGroup: 'school',
    titleAr: 'شجار الأخوات المستمر والغيرة والصراع على الألعاب',
    titleEn: 'Constant Sibling Rivalry, Fighting & Jealousy',
    categoryAr: 'علاقات الإخوة والأسرة',
    categoryEn: 'Sibling Dynamics',
    icon: '🤼',
    psychologyAr: 'شجار الإخوة ينبع غالباً من التنافس على المورد الأغلى في البيت: "انتباه الأم ومحبتها"، أو الشعور غير الواعي بالتفرقة والمقارنة.',
    psychologyEn: 'Sibling conflict usually stems from competition over the most precious family resource: mother’s attention and approval, or subtle comparison.',
    immediateStepsAr: [
      'لا تلعبي دور القاضي أو تفرضي من المخطئ ("مين اللي بدأ؟")؛ هذا يزيد الغيرة ويجعل أحدهما يلعب دور الضحية.',
      'افصلي بينهما جسدياً بحزم وهدوء حتى يهدآ: "أنتم الاتنين متعصبين، كل واحد يقعد في مكان دقيقتين".',
      'ضعي قاعدة ملكية واضحة: الألعاب المشتركة لها دور زمني، والأغراض الشخصية لا تؤخذ إلا بإذن صاحبها.',
    ],
    immediateStepsEn: [
      'Do not play the judge ("Who started it?"). This fuels resentment and victim mentality.',
      'Physically separate them calmly until cool: "Both of you are upset; let’s take 2 quiet minutes apart."',
      'Establish clear rules: shared items have a timer, personal belongings require explicit permission.',
    ],
    magicScriptAr: '"أنا بحبكم أنتم الاتنين بالتساوي، ومش هسمح بأي ضرب أو شتايم في بيتنا. اللعبة دي هتتشال نص ساعة لحد ما تتفقوا إزاي تلعبوا مع بعض بالدور."',
    magicScriptEn: '"I love you both equally, and hitting or hurtful words are not allowed in our home. This toy is going on timeout until you agree on taking turns."',
    whatToAvoidAr: 'إياكِ والمقارنة: ("شوف أخوك شاطر إزاي وأنت مش زيه!")؛ المقارنة هي السم القاتل لمحبة الإخوة.',
    whatToAvoidEn: 'Never compare: ("Why can’t you be well-behaved like your brother?"). Comparison destroys sibling affection.',
    drMariamPromptAr: 'أولادي يتشاجرون طوال اليوم ويضربون بعضهم على أتفه الأسباب، كيف أوقف شجار الإخوة وأزرع المحبة بينهم؟',
    drMariamPromptEn: 'My children constantly fight and hit each other over trivial things. How do I stop sibling rivalry and build mutual love?',
  },
  {
    id: 'homework_resistance_school',
    ageGroup: 'school',
    titleAr: 'المماطلة في المذاكرة ورفض حل الواجبات المدرسية',
    titleEn: 'Homework Resistance, Procrastination & Study Battles',
    categoryAr: 'المدرسة والتركيز',
    categoryEn: 'School & Academics',
    icon: '📚',
    psychologyAr: 'الطفل يربط المذاكرة بالملل والضغط النفسي وانتقاد الأم، أو يعاني من تشتت انتباه وصعوبة في البدء بسبب حجم المهام الكبير الذي يشعره بالعجز.',
    psychologyEn: 'Children associate homework with boredom, parental critique, or feeling overwhelmed by big tasks, leading to avoidance mechanisms.',
    immediateStepsAr: [
      'قسّمي الواجب لقطع صغيرة باستخدام تقنية البومودورو الممتعة (15 دقيقة تركيز + 5 دقائق حركة وتناول فاكهة).',
      'جهزي روتيناً ثابتاً: راحة وسناك بعد العودة من المدرسة ثم بدء المذاكرة في نفس الموعد ونفس المكتب.',
      'حولي المراجعة لألعاب وتحديات مسلية بدلاً من التسميع الجاف.',
    ],
    immediateStepsEn: [
      'Chunk tasks into bite-sized sprints (15 minutes focused work + 5 minutes movement and snack).',
      'Set an unchanging post-school routine: unwind and snack first, then homework at the same designated desk.',
      'Turn review into games, quiz battles, or flashcards instead of dry interrogation.',
    ],
    magicScriptAr: '"عارفة إن الواجب طويل ومرهق بعد يوم مدرسة كامل.. تعال نحدد 15 دقيقة نخلص فيهم صفحة الحساب دي، وبعدها نشرب عصير فريش مع بعض ونرتاح."',
    magicScriptEn: '"I know homework feels tedious after a long school day. Let’s set a timer for 15 minutes to conquer this math page, then take a smoothie break together."',
    whatToAvoidAr: 'تجنبي الوقوف فوق رأس الطفل بالملاحظات المستمرة والانتقاد على كل خطأ بالقلم الأحمر.',
    whatToAvoidEn: 'Avoid hovering over their shoulder, micromanaging every stroke, and criticizing minor errors.',
    drMariamPromptAr: 'ابني في الصف الرابع الابتدائي يقضي ساعات في المماطلة ويرفض فتح كتب المدرسة ويفقد تركيزه بسرعة، ما الحل؟',
    drMariamPromptEn: 'My 4th grader procrastinates for hours refusing to do homework and gets distracted easily. What is the practical solution?',
  },
  {
    id: 'screen_addiction_school',
    ageGroup: 'school',
    titleAr: 'إدمان الموبايل والتابلت والغضب عند سحب الشاشات',
    titleEn: 'Screen Time Addiction & Meltdowns When Devices Turn Off',
    categoryAr: 'الشاشات والتكنولوجيا',
    categoryEn: 'Digital Wellbeing & Screens',
    icon: '📱',
    psychologyAr: 'ألعاب الموبايل والفيديوهات تطلق كميات هائلة من هرمون الدوبامين (هرمون المكافأة الفورية)، وسحب الشاشة فجأة يشعر دماغ الطفل بهبوط حاد يشبه أعراض الانسحاب.',
    psychologyEn: 'Fast-paced games and video feeds release massive dopamine spikes. Abruptly turning off devices causes an emotional crash and sudden withdrawal reaction.',
    immediateStepsAr: [
      'ضعي قاعدة شاشات واضحة مسبقاً مكتوبة على الثلاجة (ساعة واحدة بعد انتهاء الواجبات).',
      'استخدمي مؤقتاً خارجياً أو منبهاً صوتياً حتى يكون المنبه هو من ينهي الوقت وليس صوت الأم.',
      'جهزي نشاطاً بديلاً جذاباً وملموساً فور انتهاء الشاشة (لعبة ليجو، رسم، خروج للدراجة).',
    ],
    immediateStepsEn: [
      'Establish a clear, written screen contract posted in sight (e.g., 1 hour after homework is completed).',
      'Use a physical countdown visual timer so the clock ends the session, not the mom’s voice.',
      'Bridge the transition with an engaging tactile activity (Lego, drawing, bike ride outside).',
    ],
    magicScriptAr: '"المؤقت رن يا بطل وميعاد الشاشة خلص.. شكراً إنك التزمت بوعدك النهاردة، تعال نشوف مين هيبني برج المكعبات أسرع."',
    magicScriptEn: '"The timer sounded and screen time is finished. Thank you for honoring our agreement today. Let’s see who can build the highest Lego tower now."',
    whatToAvoidAr: 'تجنبي خطف الموبايل من يد الطفل فجأة أو إغلاق الواي فاي بعصبية.',
    whatToAvoidEn: 'Never snatch the tablet aggressively from their hands or pull the Wi-Fi plug in anger.',
    drMariamPromptAr: 'أطفالي لا يتركون الموبايل واليوتيوب وعندما أطلب تركه يصرخون بعصبية شديدة، كيف أضع حدوداً ناجحة للشاشات؟',
    drMariamPromptEn: 'My kids are glued to phones/tablets and scream aggressively when asked to stop. How do I enforce healthy digital boundaries?',
  },

  // 3. المراهقة المبكرة (11 - 15 سنة)
  {
    id: 'answering_back_teen',
    ageGroup: 'teen',
    titleAr: 'العناد، والرد بعصبية، وقلة الاحترام للمراهق',
    titleEn: 'Teen Attitude, Answering Back & Disrespectful Tone',
    categoryAr: 'التواصل وسن المراهقة',
    categoryEn: 'Teen Communication',
    icon: '🗣️',
    psychologyAr: 'التغيرات الهرمونية السريعة مع إعادة هيكلة الدماغ العاطفي تجعل المراهق سريع التأثر والاندفاع. رده الحاد غالباً ما يكون تعبيراً عن شعوره بأن رأيه مهمش أو أنه يُعامل كطفل صغير.',
    psychologyEn: 'Intense hormonal surges and brain rewiring make teens sensitive to perceived disrespect or being micromanaged like a little child.',
    immediateStepsAr: [
      'افصلي بين نبرة الصوت والمضمون: قفي بهدوء تام وقولي "أنا مستعدة أسمع رأيك، بس مش بالنبرة دي".',
      'لا تردي على العصيان بعصبية مماثلة؛ هدوءك يسحب الوقود من نوبة غضب المراهق.',
      'ناقشي المشكلة بعد أن تهدأ المشاعر بساعتين أو في وقت المساء بهدوء وخصوصية.',
    ],
    immediateStepsEn: [
      'Separate tone from message: stay grounded and say "I want to hear your perspective, but not in this disrespectful tone."',
      'Never match their volume; your adult calm de-escalates their hormonal fire.',
      'Debrief the situation a few hours later in private over a snack or calm walk.',
    ],
    magicScriptAr: '"أنا بحترمك وبقدر إنك كبرت وليك رأي، ويهمني جداً أسمع وجهة نظرك، بس الاحترام بيننا خط أحمر مش بنعديه. لما تهدى هكون مستنياك في الصالة نتكلم."',
    magicScriptEn: '"I respect you and recognize you are growing up with your own opinions. But mutual respect in our home is non-negotiable. When you are calm, I am here to talk."',
    whatToAvoidAr: 'تجنبي السخرية أو إحراجه أمام إخوته أو التهديد بحرمانه من كل شيء دفعة واحدة.',
    whatToAvoidEn: 'Avoid sarcasm, shaming them in front of siblings, or issuing impossible catastrophic threats.',
    drMariamPromptAr: 'ابني عمره 13 سنة أصبح سريع الغضب ويرد عليّ بنبرة غير لائقة ويغلق باب غرفته بقوة، كيف أكسب ثقته بدون ضعف؟',
    drMariamPromptEn: 'My 13-year-old snaps back disrespectfully and slams doors. How do I handle teen attitude while holding firm respectful boundaries?',
  },
  {
    id: 'isolation_social_media_teen',
    ageGroup: 'teen',
    titleAr: 'العزلة في الغرفة، والسرية المفرطة، واستخدام السوشيال ميديا',
    titleEn: 'Bedroom Isolation, Excessive Secrecy & Social Media Use',
    categoryAr: 'الأمان والخصوصية للمراهق',
    categoryEn: 'Teen Safety & Privacy',
    icon: '🔒',
    psychologyAr: 'المراهق يسعى لتكوين هويته الذاتية وبناء عالمه الاجتماعي بعيداً عن أعين الأهل، لكنه في نفس الوقت يحتاج للشعور بأن أسرته ملاذ آمن غير قاضٍ عليه.',
    psychologyEn: 'Teens naturally seek psychological individuation and peer bonding, but still desperately need to know their parents remain an unconditional, non-judgmental safe harbor.',
    immediateStepsAr: [
      'اجعلي قاعدة أسرية مقدسة: لا هواتف أو شاشات داخل غرف النوم وقت النوم لجميع أفراد الأسرة.',
      'ابني جسور المحادثات غير التحقيقية: شاركيه اهتماماته (رياضة، ألعاب، بودكاست) بدون نصائح مستمرة.',
      'حددي وجبة واحدة يومياً تجمع كل أفراد العائلة بدون أي هواتف على السفرة.',
    ],
    immediateStepsEn: [
      'Establish a universal household rule: no phones or screens inside bedrooms overnight for everyone.',
      'Build non-interrogative casual connection: ask about their interests, games, or music without moralizing.',
      'Protect at least one daily family meal where all devices are parked away from the table.',
    ],
    magicScriptAr: '"أنا بحترم خصوصيتك ومش هتجسس عليك يا بني، لكن من واجبي كأم إني أحميك وأطمن عليك. لو قابلت أي موقف غريب أو مزعج أونلاين أنا في ضهرك دايماً ومش هحاسبك."',
    magicScriptEn: '"I respect your privacy and will not snoop on you, but as your mother my duty is to ensure your safety. If you ever encounter anything strange or distressing online, I have your back."',
    whatToAvoidAr: 'تجنبي التجسس السري على رسائله أو التفتيش في متعلقاته لأن ذلك يدمر حبل الثقة بينكما نهائياً.',
    whatToAvoidEn: 'Avoid secret snooping on chats or invading personal spaces, which shatters trust and pushes them into deeper underground secrecy.',
    drMariamPromptAr: 'ابنتي في عمر 14 سنة تقضي كل وقتها مغلقة باب غرفتها على الهاتف وترفض الجلوس معنا، كيف أحتويها وأحميها؟',
    drMariamPromptEn: 'My 14-year-old daughter isolates in her room on social media and withdraws from the family. How do I reconnect and protect her?',
  },
];

export interface RewardItem {
  id: string;
  taskAr: string;
  taskEn: string;
  points: number;
  completed: boolean;
}

export const DEFAULT_TASKS: RewardItem[] = [
  { id: '1', taskAr: 'عمل الواجب المدرسي بدون تذمر أو مماطلة', taskEn: 'Complete homework without delay or tantrums', points: 2, completed: false },
  { id: '2', taskAr: 'التوقف فوراً عند رنين مؤقت الموبايل أو الشاشة', taskEn: 'Turn off screens immediately when the timer sounds', points: 2, completed: false },
  { id: '3', taskAr: 'مشاركة لعبة بهدوء مع الأخ وتجنب الشجار', taskEn: 'Share toys peacefully with sibling without fighting', points: 3, completed: false },
  { id: '4', taskAr: 'النوم في السرير في الموعد المحدد بروتين هادئ', taskEn: 'Go to bed on time following calm evening routine', points: 2, completed: false },
  { id: '5', taskAr: 'ترتيب الألعاب أو السرير بعد الاستيقاظ', taskEn: 'Tidy up bed or toys after use', points: 1, completed: false },
];
