import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Award,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Copy,
  Check,
  Brain,
  AlertOctagon,
  Zap,
  Star,
  Plus,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  where,
  addDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import { trackAppEvent } from '../utils/visitorTracking';
import {
  CHILD_PROBLEMS,
  DEFAULT_TASKS,
  AgeGroup,
  ProblemItem,
  RewardItem,
} from '../utils/problemSolverData';
import { Language, Theme } from '../utils/translations';

interface ChildProblemsSolverProps {
  language: Language;
  theme?: Theme;
  onOpenAIChatWithMessage?: (prompt: string) => void;
}

export const ChildProblemsSolver: React.FC<ChildProblemsSolverProps> = ({
  language,
  onOpenAIChatWithMessage,
}) => {
  const { user } = useFirebase();
  const isAr = language === 'ar';
  const [selectedAge, setSelectedAge] = useState<AgeGroup | 'all'>('all');
  const [expandedProblemId, setExpandedProblemId] = useState<string | null>('stubbornness_toddler');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hasUsefulResult, setHasUsefulResult] = useState(false);

  const [cmsProblems, setCmsProblems] = useState<ProblemItem[] | null>(null);
  const [tasks, setTasks] = useState<RewardItem[]>(DEFAULT_TASKS);
  const [rewardGoal] = useState<string>(
    isAr ? 'نزهة ممتعة في حديقة الألعاب + آيس كريم' : 'Fun trip to the playground + Ice cream'
  );
  const [newTaskInput, setNewTaskInput] = useState('');

  const [isCalmSosActive, setIsCalmSosActive] = useState(false);
  const [calmTimer, setCalmTimer] = useState(60);

  const shareUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://mammies-4iq7.vercel.app';
  const shareWhatsAppHref = `https://wa.me/?text=${encodeURIComponent(
    `جرّبي تطبيق ماميز (Mammies) للتربية الإيجابية وحل مشكلات الأطفال بدون صراخ 👇\n${shareUrl}`
  )}`;

  // Listen to Owner-managed /problems CMS collection
  useEffect(() => {
    const q = query(
      collection(db, 'problems'),
      where('published', '==', true)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setCmsProblems(null);
          return;
        }
        const docsSorted = [...snap.docs].sort(
          (a, b) => Number(a.data().sortOrder ?? 0) - Number(b.data().sortOrder ?? 0)
        );
        const items: ProblemItem[] = docsSorted.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ageGroup: (data.ageGroup as AgeGroup) || 'toddler',
            titleAr: String(data.titleAr || ''),
            titleEn: String(data.titleEn || data.titleAr || ''),
            categoryAr: String(data.categoryAr || ''),
            categoryEn: String(data.categoryEn || data.categoryAr || ''),
            icon: String(data.emoji || '🌱'),
            psychologyAr: String(data.whyHappensAr || ''),
            psychologyEn: String(data.whyHappensEn || data.whyHappensAr || ''),
            immediateStepsAr: Array.isArray(data.stepsAr) ? data.stepsAr.map(String) : [],
            immediateStepsEn: Array.isArray(data.stepsEn) ? data.stepsEn.map(String) : [],
            magicScriptAr: String(data.magicScriptAr || ''),
            magicScriptEn: String(data.magicScriptEn || data.magicScriptAr || ''),
            whatToAvoidAr: String(data.whatToAvoidAr || ''),
            whatToAvoidEn: String(data.whatToAvoidEn || data.whatToAvoidAr || ''),
            drMariamPromptAr: String(data.titleAr || ''),
            drMariamPromptEn: String(data.titleEn || data.titleAr || ''),
          };
        });
        setCmsProblems(items);
        if (items.length > 0 && !items.some((x) => x.id === expandedProblemId)) {
          setExpandedProblemId(items[0].id);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'problems');
      }
    );
    return () => unsub();
  }, []);

  // Listen to signed-in Mother's personal Star Reward Tasks
  useEffect(() => {
    if (!user) {
      setTasks(DEFAULT_TASKS);
      return;
    }
    const path = `users/${user.uid}/rewardTasks`;
    const q = query(collection(db, 'users', user.uid, 'rewardTasks'), orderBy('createdAt', 'asc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setTasks(DEFAULT_TASKS);
          return;
        }
        const list: RewardItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            taskAr: String(data.taskAr || ''),
            taskEn: String(data.taskEn || data.taskAr || ''),
            points: Number(data.points ?? 2),
            completed: Boolean(data.completed),
          };
        });
        setTasks(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return () => unsub();
  }, [user]);

  const activeProblemsList = cmsProblems ?? CHILD_PROBLEMS;
  const filteredProblems = activeProblemsList.filter((p) => {
    if (selectedAge === 'all') return true;
    return p.ageGroup === selectedAge;
  });

  const totalPoints = tasks
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + t.points, 0);

  const goalTargetPoints = 10;
  const rewardProgress = Math.min(100, Math.round((totalPoints / goalTargetPoints) * 100));

  const toggleTask = async (taskId: string) => {
    setHasUsefulResult(true);
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextCompleted = !target.completed;

    if (nextCompleted) {
      confetti({
        particleCount: 45,
        spread: 55,
        origin: { y: 0.8 },
      });
    }

    if (user && !taskId.startsWith('t')) {
      const path = `users/${user.uid}/rewardTasks/${taskId}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'rewardTasks', taskId), {
          completed: nextCompleted,
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }

    if (user && taskId.startsWith('t')) {
      // Seed defaults cleanly into Firestore on first toggle if needed, or just persist this custom item
      const path = `users/${user.uid}/rewardTasks`;
      try {
        for (const item of tasks) {
          await addDoc(collection(db, 'users', user.uid, 'rewardTasks'), {
            userId: user.uid,
            taskAr: item.taskAr.slice(0, 160),
            taskEn: item.taskEn.slice(0, 160),
            points: item.points,
            completed: item.id === taskId ? nextCompleted : item.completed,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    }

    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, completed: nextCompleted } : t))
    );
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTaskInput.trim().slice(0, 160);
    if (!clean) return;

    if (user) {
      const path = `users/${user.uid}/rewardTasks`;
      try {
        await addDoc(collection(db, 'users', user.uid, 'rewardTasks'), {
          userId: user.uid,
          taskAr: clean,
          taskEn: clean,
          points: 2,
          completed: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setNewTaskInput('');
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    }

    const newTask: RewardItem = {
      id: `task-${Date.now()}`,
      taskAr: clean,
      taskEn: clean,
      points: 2,
      completed: false,
    };
    setTasks((prev) => [...prev, newTask]);
    setNewTaskInput('');
  };

  const handleCopyScript = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setHasUsefulResult(true);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const triggerCalmSos = () => {
    setHasUsefulResult(true);
    setIsCalmSosActive(true);
    setCalmTimer(60);
    const interval = setInterval(() => {
      setCalmTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsCalmSosActive(false);
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
  };

  return (
    <section
      id="child-problems-solver"
      className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-b border-neutral-200 dark:border-white/10 transition-colors duration-200"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-black tracking-wide text-[#FF7900]">
            {isAr
              ? 'دليل التربية الإيجابية · من عمر 2 إلى 15 سنة'
              : 'Positive Parenting Guide · Ages 2 to 15'}
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#111114] dark:text-white [text-wrap:balance]">
            {isAr ? (
              <>
                حل مشكلات الأطفال والعناد{' '}
                <span className="text-[#FF7900]">
                  بدون صراخ أو صدام
                </span>
              </>
            ) : (
              <>
                Solve Child Defiance & Daily Battles{' '}
                <span className="text-[#FF7900]">
                  Without Yelling
                </span>
              </>
            )}
          </h2>

          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {isAr
              ? 'خطط عملية سريعة لشجار الإخوة، عناد الواجبات، رفض الطعام، وتنظيم وقت الموبايل.'
              : 'Practical blueprints for sibling rivalry, homework delays, picky eating, and screen limits.'}
          </p>
        </div>

        {/* Calm Mom SOS Button */}
        <button
          type="button"
          onClick={triggerCalmSos}
          className="min-h-[48px] px-5 py-2.5 rounded-2xl border border-amber-300 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-xs font-bold transition flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            {isAr ? 'مساعد هدوء الأم السريع (60 ثانية)' : 'Mom Calm SOS (60s Reset)'}
          </span>
        </button>
      </div>

      {/* 60-Second Calm SOS Panel */}
      {isCalmSosActive && (
        <div className="mb-8 p-6 sm:p-8 rounded-3xl border border-amber-300 dark:border-amber-800/60 bg-amber-50/70 dark:bg-[#18181B] text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-white dark:bg-[#111114] border-2 border-[#FF7900] text-[#FF7900] flex items-center justify-center mx-auto text-xl font-mono font-black tabular-nums">
            {calmTimer}s
          </div>
          <h3 className="text-lg font-black text-[#111114] dark:text-white">
            {isAr ? 'توقفي الآن يا ماما وخذي نفساً عميقاً' : 'Pause right now, Mom, and breathe deeply'}
          </h3>
          <p className="text-xs sm:text-sm max-w-lg mx-auto leading-relaxed text-neutral-700 dark:text-neutral-300">
            {isAr
              ? 'طفلكِ لا يهاجمكِ ولا يتعمد إغاظتكِ، هو فقط لا يملك مهارات إدارة مشاعره بعد. هدوءكِ الآن هو السلاح الأقوى لحل الموقف.'
              : 'Your child is not attacking you; they simply lack mature emotional regulation. Your calm is the strongest anchor.'}
          </p>
          <div className="flex items-center justify-center gap-3 text-xs text-amber-800 dark:text-amber-300 font-bold">
            <span>{isAr ? 'شهيق 4 ثوانٍ' : 'Inhale 4s'}</span>
            <span>·</span>
            <span>{isAr ? 'حبس 4 ثوانٍ' : 'Hold 4s'}</span>
            <span>·</span>
            <span>{isAr ? 'زفير 4 ثوانٍ' : 'Exhale 4s'}</span>
          </div>
          <button
            type="button"
            onClick={() => setIsCalmSosActive(false)}
            className="min-h-[44px] px-5 rounded-xl text-xs font-bold bg-white dark:bg-[#111114] border border-neutral-300 dark:border-white/15 text-[#111114] dark:text-neutral-100 hover:border-[#FF7900] cursor-pointer"
          >
            {isAr ? 'أشعر بالهدوء الآن، إغلاق' : 'I feel calm now, close'}
          </button>
        </div>
      )}

      {/* AGE GROUP TABS (Shown FIRST so stressed moms reach solutions immediately) */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {(
          [
            { id: 'all', ar: 'جميع الأعمار (2 - 15 سنة)', en: 'All Ages (2 - 15 yrs)' },
            { id: 'toddler', ar: 'البراعم (2 - 5 سنوات)', en: 'Toddlers (2 - 5 yrs)' },
            { id: 'school', ar: 'المدرسة (6 - 10 سنوات)', en: 'School Kids (6 - 10 yrs)' },
            { id: 'teen', ar: 'المراهقة (11 - 15 سنة)', en: 'Teens (11 - 15 yrs)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSelectedAge(tab.id)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer border ${
              selectedAge === tab.id
                ? 'bg-[#FF7900] text-white border-[#FF7900] shadow-xs'
                : 'bg-white dark:bg-[#18181B] text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-white/10 hover:border-[#FF7900]/60'
            }`}
          >
            {isAr ? tab.ar : tab.en}
          </button>
        ))}
      </div>

      {/* PROBLEM CARDS ACCORDION */}
      <div className="space-y-3">
        {filteredProblems.map((problem) => {
          const isExpanded = expandedProblemId === problem.id;
          const title = isAr ? problem.titleAr : problem.titleEn;
          const category = isAr ? problem.categoryAr : problem.categoryEn;
          const psychology = isAr ? problem.psychologyAr : problem.psychologyEn;
          const steps = isAr ? problem.immediateStepsAr : problem.immediateStepsEn;
          const script = isAr ? problem.magicScriptAr : problem.magicScriptEn;
          const avoid = isAr ? problem.whatToAvoidAr : problem.whatToAvoidEn;
          const prompt = isAr ? problem.drMariamPromptAr : problem.drMariamPromptEn;

          return (
            <div
              key={problem.id}
              className={`rounded-2xl border transition-colors bg-white dark:bg-[#18181B] ${
                isExpanded
                  ? 'border-[#FF7900]/60 shadow-sm'
                  : 'border-neutral-200 dark:border-white/10'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setHasUsefulResult(true);
                  setExpandedProblemId(isExpanded ? null : problem.id);
                }}
                className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer text-start"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 flex items-center justify-center text-xl shrink-0">
                    {problem.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-[#FF7900]">
                      {category}
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-[#111114] dark:text-white mt-0.5 leading-snug">
                      {title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400 hidden sm:inline font-bold">
                    {isExpanded ? (isAr ? 'إخفاء الحل' : 'Hide') : (isAr ? 'عرض الخطة' : 'View Plan')}
                  </span>
                  <span className="w-9 h-9 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 flex items-center justify-center text-neutral-600 dark:text-neutral-300">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 sm:px-5 pb-5 pt-4 border-t border-neutral-200 dark:border-white/10 space-y-4">
                  {/* 1. Psychological Reason */}
                  <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-black text-[#111114] dark:text-white">
                      <Brain className="w-4 h-4 text-[#FF7900]" />
                      <span>{isAr ? 'لماذا يتصرف طفلكِ هكذا؟' : 'Why This Happens'}</span>
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                      {psychology}
                    </p>
                  </div>

                  {/* 2. Step-by-Step Immediate Action Plan */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-black text-[#111114] dark:text-white">
                      <ShieldCheck className="w-4 h-4 text-[#FF7900]" />
                      <span>{isAr ? 'خطوات التعامل الهادئ (خطوة بخطوة):' : 'Immediate Action Plan:'}</span>
                    </div>
                    <div className="space-y-2">
                      {steps.map((step, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-[#FFF4EB]/70 dark:bg-[#FF7900]/10 border border-[#FF7900]/25 flex items-start gap-3 text-[#111114] dark:text-neutral-100"
                        >
                          <span className="w-5 h-5 rounded-md bg-[#FF7900] text-white text-xs font-mono font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="text-xs sm:text-sm leading-relaxed">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3. The Magic Script */}
                  <div className="p-4 rounded-2xl bg-[#FFF4EB] dark:bg-[#111114] border border-[#FF7900]/35 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-black text-[#FF7900]">
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>{isAr ? 'العبارة البديلة للصراخ (قوليها لطفلك):' : 'What to Say Word-for-Word:'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyScript(problem.id, script)}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#FF7900] hover:bg-[#E56800] text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {copiedId === problem.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{isAr ? 'نسخ الجملة' : 'Copy'}</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#18181B] border border-[#FF7900]/25 text-xs sm:text-sm font-bold leading-relaxed text-[#111114] dark:text-neutral-100">
                      {script}
                    </div>
                  </div>

                  {/* 4. What NOT to do */}
                  <div className="p-3.5 rounded-xl bg-neutral-100 dark:bg-[#111114] border border-neutral-200 dark:border-white/10 flex items-start gap-2.5 text-neutral-700 dark:text-neutral-300">
                    <AlertOctagon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed">
                      <strong className="text-[#111114] dark:text-white">
                        {isAr ? 'تجنّبي: ' : 'What to avoid: '}
                      </strong>
                      {avoid}
                    </div>
                  </div>

                  {/* 5. One-Click AI Consultation & Share With Friend */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    {hasUsefulResult && (
                      <a
                        href={shareWhatsAppHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          void trackAppEvent('share_click', 'parenting_tips', user);
                        }}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition inline-flex items-center gap-2 shadow-xs"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{isAr ? 'شاركي مع صديقتك' : 'Share with a Friend'}</span>
                      </a>
                    )}

                    {onOpenAIChatWithMessage && (
                      <button
                        type="button"
                        onClick={() => onOpenAIChatWithMessage(prompt)}
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#111114] hover:bg-[#1E1E24] dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-[#111114] text-xs font-black transition flex items-center gap-2 cursor-pointer ms-auto"
                      >
                        <MessageCircle className="w-4 h-4 text-[#FF7900]" />
                        <span>
                          {isAr
                            ? 'اسألي د. مريم لمتابعة هذه المشكلة'
                            : 'Ask Dr. Mariam for Guidance'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Share Useful Tips CTA Banner after first interaction */}
      {hasUsefulResult && (
        <div className="mt-6 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-200">
            {isAr
              ? 'هل أعجبتكِ الخطة التربوية؟ أفيدي غيركِ وشاركي التطبيق مع صديقتكِ الآن'
              : 'Found this parenting plan helpful? Share Mammies with a friend!'}
          </div>
          <a
            href={shareWhatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              void trackAppEvent('share_click', 'parenting_tips_banner', user);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-2 transition shadow-xs"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{isAr ? 'شاركي مع صديقتك' : 'Share with a Friend'}</span>
          </a>
        </div>
      )}

      {/* SMART REWARD BOARD & FAMILY CONTRACT (Moved cleanly below solutions) */}
      <div className="mt-8 p-5 sm:p-6 rounded-3xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#18181B] space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-white/10 pb-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#FF7900]/12 border border-[#FF7900]/30 text-[#FF7900] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-[#111114] dark:text-white">
                {isAr ? 'لوحة نجوم المكافآت والاتفاق الأسري' : 'Family Agreement & Star Rewards Board'}
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5">
                {isAr
                  ? 'شجعي طفلك على إتمام السلوك الإيجابي وجمع النجوم للوصول للمكافأة المتفق عليها.'
                  : 'Reward positive daily habits with stars toward a shared family goal.'}
              </p>
            </div>
          </div>

          <div className="text-right sm:text-left shrink-0">
            <div className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400">
              {isAr ? 'مجموع النجوم' : 'Total Stars'}
            </div>
            <div className="text-xl font-black flex items-center gap-1.5 font-mono tabular-nums text-[#FF7900]">
              <Star className="w-5 h-5 fill-current" />
              <span>{totalPoints} / {goalTargetPoints}</span>
            </div>
          </div>
        </div>

        {/* Reward Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-bold text-neutral-700 dark:text-neutral-200">
            <span>
              {isAr ? 'المكافأة المستهدفة:' : 'Target Reward:'}{' '}
              <strong className="text-[#FF7900]">{rewardGoal}</strong>
            </span>
            <span className="font-mono tabular-nums text-[#FF7900]">{rewardProgress}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#FF7900] transition-all duration-500 rounded-full"
              style={{ width: `${rewardProgress}%` }}
            />
          </div>
          {totalPoints >= goalTargetPoints && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 text-xs text-center font-bold">
              {isAr
                ? 'مبروك! حقق الطفل الهدف وحان وقت تقديم المكافأة المتفق عليها!'
                : 'Hooray! Goal reached! Time to grant the reward!'}
            </div>
          )}
        </div>

        {/* Task List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {tasks.map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => toggleTask(task.id)}
              className={`min-h-[52px] p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 cursor-pointer text-start ${
                task.completed
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800/60'
                  : 'bg-[#F5F5F7] dark:bg-[#111114] border-neutral-200 dark:border-white/10 hover:border-[#FF7900]/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold transition shrink-0 ${
                    task.completed
                      ? 'bg-emerald-600 text-white'
                      : 'border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-[#18181B]'
                  }`}
                >
                  {task.completed ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : null}
                </span>
                <span
                  className={`text-xs font-bold ${
                    task.completed
                      ? 'text-neutral-400 dark:text-neutral-500 line-through'
                      : 'text-[#111114] dark:text-neutral-100'
                  }`}
                >
                  {isAr ? task.taskAr : task.taskEn}
                </span>
              </div>

              <span className="flex items-center gap-1 text-[11px] font-mono tabular-nums text-[#FF7900] font-black shrink-0">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>+{task.points}</span>
              </span>
            </button>
          ))}
        </div>

        {/* Add Custom Task Form */}
        <form onSubmit={handleAddTask} className="flex gap-2">
          <input
            type="text"
            value={newTaskInput}
            onChange={(e) => setNewTaskInput(e.target.value)}
            placeholder={
              isAr
                ? 'أضيفي مهمة أو سلوكاً إيجابياً (مثال: ترتيب السرير)...'
                : 'Add a positive habit to encourage...'
            }
            className="flex-1 min-h-[44px] py-2 px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 text-xs sm:text-sm text-[#111114] dark:text-white placeholder-neutral-400 focus:outline-none focus:border-[#FF7900]"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'إضافة' : 'Add'}</span>
          </button>
        </form>
      </div>
    </section>
  );
};
