import React, { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  Baby,
  Syringe,
  Utensils,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  BookOpen,
  ChevronLeft,
  ChevronDown,
  Moon,
  Droplets,
  Lightbulb,
  Clock,
  Check,
  Cloud,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import { DeviceInfo } from '../utils/pwa-utils';

interface MammiesAppExperienceProps {
  deviceInfo: DeviceInfo;
  isInstalled: boolean;
  onOpenInstallModal: () => void;
  onOpenAIChat?: () => void;
}

interface FeedLog {
  id: string;
  type: 'breast' | 'bottle' | 'solid';
  amount: string;
  time: string;
  notes: string;
}

interface DiaperLog {
  id: string;
  state: 'dry' | 'wet' | 'dirty';
  timeLabel: string;
  ts: number;
}

interface SleepSession {
  startTs: number | null;
  todayMinutes: number;
  dateKey: string;
}

interface VaccineItem {
  id: string;
  age: string;
  name: string;
  done: boolean;
}

const DEFAULT_FEED_LOGS: FeedLog[] = [
  { id: '1', type: 'breast', amount: 'رضاعة طبيعية', time: '08:30 ص', notes: 'الجانب الأيمن - 15 دقيقة' },
  { id: '2', type: 'solid', amount: 'وجبة سيريلاك وشوفان', time: '11:00 ص', notes: 'تناول 4 ملاعق بحماس' },
  { id: '3', type: 'bottle', amount: 'حليب 120 مل', time: '02:15 م', notes: 'نام بعدها مباشرة' },
];

const DEFAULT_VACCINES: VaccineItem[] = [
  { id: 'v1', age: 'عند الولادة', name: 'الدرن + الالتهاب الكبدي ب (جرعة صفرية)', done: true },
  { id: 'v2', age: 'شهرين', name: 'الخماسي + شلل الأطفال', done: true },
  { id: 'v3', age: '4 شهور', name: 'الجرعة الثانية من الخماسي + شلل الأطفال + الروتا', done: true },
  { id: 'v4', age: '6 شهور', name: 'الجرعة الثالثة من الخماسي + شلل الأطفال الفموي', done: true },
  { id: 'v5', age: '9 شهور', name: 'شلل الأطفال + فيتامين أ (الجرعة الأولى)', done: false },
  { id: 'v6', age: '12 شهر (سنة)', name: 'تطعيم الثلاثي الفيروسي MMR', done: false },
  { id: 'v7', age: '18 شهر', name: 'الجرعة المنشطة للخماسي والثلاثي الفيروسي', done: false },
];

const DAILY_BABY_TIPS = [
  'النوم على الظهر يمنح طفلكِ أماناً أكبر وراحة أفضل خلال شهوره الأولى.',
  'تجشئة الرضيع بلطف بعد كل رضعة تقلل الغازات والمغص الليلي بشكل ملحوظ.',
  'التحدث والغناء لطفلكِ أثناء تغيير الحفاظ يقوّي الرابط العاطفي ونطق الكلمات الأولى.',
  'البدء بصنف غذائي واحد كل 3 أيام يساعدكِ على اكتشاف أي حساسية مبكراً بسهولة.',
];

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function formatAgoArabic(minutes: number): string {
  if (minutes < 1) return 'الآن';
  if (minutes < 60) return `منذ ${minutes} د`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `منذ ${h} س ${m} د` : `منذ ${h} س`;
}

export const MammiesAppExperience: React.FC<MammiesAppExperienceProps> = ({
  isInstalled,
  onOpenInstallModal,
}) => {
  const { user, userProfile, openAuthModal } = useFirebase();

  const [expandedCard, setExpandedCard] = useState<'feed' | 'diaper' | 'vaccines' | null>('feed');
  const [secondaryView, setSecondaryView] = useState<'none' | 'pregnancy' | 'food' | 'tips'>('none');

  const [babyName, setBabyName] = useState('آدم');
  const [babyAgeMonths, setBabyAgeMonths] = useState(7);
  const [babyWeight, setBabyWeight] = useState('8.2');
  const [editingBaby, setEditingBaby] = useState(false);

  const [feedLogs, setFeedLogs] = useState<FeedLog[]>(() => {
    try {
      const saved = localStorage.getItem('mammies_feed_logs');
      return saved ? JSON.parse(saved) : DEFAULT_FEED_LOGS;
    } catch {
      return DEFAULT_FEED_LOGS;
    }
  });

  const [newFeedType, setNewFeedType] = useState<'breast' | 'bottle' | 'solid'>('breast');
  const [newFeedAmount, setNewFeedAmount] = useState('');
  const [newFeedNotes, setNewFeedNotes] = useState('');

  // Sleep tracking (live timer persisted in localStorage)
  const [sleep, setSleep] = useState<SleepSession>(() => {
    try {
      const saved = localStorage.getItem('mammies_baby_sleep');
      if (saved) {
        const parsed = JSON.parse(saved) as SleepSession;
        if (parsed.dateKey === getTodayKey()) return parsed;
        return { startTs: parsed.startTs, todayMinutes: 0, dateKey: getTodayKey() };
      }
    } catch {}
    return { startTs: null, todayMinutes: 0, dateKey: getTodayKey() };
  });
  const [nowTick, setNowTick] = useState(Date.now());

  // Diaper tracking (persisted in localStorage)
  const [diapers, setDiapers] = useState<DiaperLog[]>(() => {
    try {
      const saved = localStorage.getItem('mammies_baby_diapers');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [vaccines, setVaccines] = useState<VaccineItem[]>(DEFAULT_VACCINES);
  const [lastPeriodDate, setLastPeriodDate] = useState('2026-03-01');
  const [dueInfo, setDueInfo] = useState<{ week: number; dueDate: string; babySize: string }>({
    week: 24,
    dueDate: '2026-12-06',
    babySize: 'حبة ذرة (حوالي 30 سم و 600 جرام)',
  });

  useEffect(() => {
    if (!sleep.startTs) return;
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [sleep.startTs]);

  useEffect(() => {
    try {
      localStorage.setItem('mammies_baby_sleep', JSON.stringify(sleep));
    } catch {}
  }, [sleep]);

  useEffect(() => {
    try {
      localStorage.setItem('mammies_baby_diapers', JSON.stringify(diapers.slice(0, 20)));
    } catch {}
  }, [diapers]);

  // Sync user profile baby info from Firestore when signed in
  useEffect(() => {
    if (!userProfile) return;
    if (userProfile.babyName) setBabyName(userProfile.babyName);
    if (typeof userProfile.babyAgeMonths === 'number') setBabyAgeMonths(userProfile.babyAgeMonths);
    if (userProfile.babyWeight) setBabyWeight(userProfile.babyWeight);
    if (userProfile.lastPeriodDate) {
      setLastPeriodDate(userProfile.lastPeriodDate);
      calculateDueDate(userProfile.lastPeriodDate);
    }
  }, [userProfile]);

  // Listen to /users/{uid}/feedLogs when signed in
  useEffect(() => {
    if (!user) {
      try {
        const saved = localStorage.getItem('mammies_feed_logs');
        setFeedLogs(saved ? JSON.parse(saved) : DEFAULT_FEED_LOGS);
      } catch {
        setFeedLogs(DEFAULT_FEED_LOGS);
      }
      return;
    }

    const path = `users/${user.uid}/feedLogs`;
    const q = query(collection(db, 'users', user.uid, 'feedLogs'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setFeedLogs([]);
          return;
        }
        setFeedLogs(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              type: (data.type as 'breast' | 'bottle' | 'solid') || 'breast',
              amount: String(data.amount || ''),
              time: String(data.timeLabel || ''),
              notes: String(data.notes || ''),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return () => unsub();
  }, [user]);

  // Listen to /users/{uid}/vaccines when signed in
  useEffect(() => {
    if (!user) {
      setVaccines(DEFAULT_VACCINES);
      return;
    }

    const path = `users/${user.uid}/vaccines`;
    const unsub = onSnapshot(
      collection(db, 'users', user.uid, 'vaccines'),
      (snap) => {
        const doneMap = new Map<string, boolean>();
        snap.docs.forEach((d) => doneMap.set(d.id, Boolean(d.data().done)));
        setVaccines(
          DEFAULT_VACCINES.map((v) => ({
            ...v,
            done: doneMap.has(v.id) ? Boolean(doneMap.get(v.id)) : v.done,
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem('mammies_feed_logs', JSON.stringify(feedLogs));
    } catch {}
  }, [feedLogs, user]);

  const calculateDueDate = (dateStr: string) => {
    if (!dateStr) return;
    const lmp = new Date(dateStr);
    if (isNaN(lmp.getTime())) return;

    const due = new Date(lmp.getTime() + 280 * 24 * 60 * 60 * 1000);
    const today = new Date();
    const diffMs = today.getTime() - lmp.getTime();
    const currentWeek = Math.max(1, Math.min(42, Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000))));

    let size = 'حبة سمسم';
    if (currentWeek >= 40) size = 'بطيخة كاملة (جاهز للولادة)';
    else if (currentWeek >= 36) size = 'حبة بابايا كبيرة';
    else if (currentWeek >= 30) size = 'حبة كرنب';
    else if (currentWeek >= 24) size = 'حبة ذرة (حوالي 30 سم و 600 جرام)';
    else if (currentWeek >= 18) size = 'حبة فلفل رومي حلو';
    else if (currentWeek >= 12) size = 'حبة ليمون';
    else if (currentWeek >= 8) size = 'حبة توت';

    setDueInfo({
      week: currentWeek,
      dueDate: due.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }),
      babySize: size,
    });
  };

  const handleSaveBabyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditingBaby(false);
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        babyName: (babyName.trim() || 'طفلي').slice(0, 60),
        babyAgeMonths: Math.max(0, Math.min(240, Math.round(Number(babyAgeMonths) || 0))),
        babyWeight: (babyWeight.trim() || '0').slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleLastPeriodChange = async (dateVal: string) => {
    setLastPeriodDate(dateVal);
    calculateDueDate(dateVal);
    if (!user || !dateVal) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        lastPeriodDate: dateVal.slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const toggleVaccine = async (id: string) => {
    const target = vaccines.find((v) => v.id === id);
    if (!target) return;
    const nextDone = !target.done;
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'vaccines', id), {
          userId: user.uid,
          done: nextDone,
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/vaccines/${id}`);
      }
    }
    setVaccines(vaccines.map((v) => (v.id === id ? { ...v, done: nextDone } : v)));
  };

  const addFeed = async (quickType?: 'breast' | 'bottle' | 'solid') => {
    const chosenType = quickType || newFeedType;
    const amount = (
      quickType
        ? chosenType === 'breast'
          ? 'رضاعة طبيعية'
          : chosenType === 'bottle'
          ? 'حليب 120 مل'
          : 'وجبة صلبة'
        : newFeedAmount.trim() || (chosenType === 'breast' ? 'رضاعة طبيعية' : 'وجبة')
    ).slice(0, 120);
    const timeLabel = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }).slice(0, 40);
    const notes = quickType ? '' : newFeedNotes.trim().slice(0, 240);

    if (user) {
      try {
        await addDoc(collection(db, 'users', user.uid, 'feedLogs'), {
          userId: user.uid,
          type: chosenType,
          amount,
          timeLabel,
          notes,
          createdAt: serverTimestamp(),
        });
        setNewFeedAmount('');
        setNewFeedNotes('');
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/feedLogs`);
      }
    }

    const item: FeedLog = {
      id: Date.now().toString(),
      type: chosenType,
      amount,
      time: timeLabel,
      notes,
    };
    setFeedLogs([item, ...feedLogs]);
    setNewFeedAmount('');
    setNewFeedNotes('');
  };

  const deleteFeed = async (id: string) => {
    if (user) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'feedLogs', id));
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/feedLogs/${id}`);
      }
    }
    setFeedLogs(feedLogs.filter((f) => f.id !== id));
  };

  const toggleSleepTimer = () => {
    setNowTick(Date.now());
    setSleep((prev) => {
      if (prev.startTs) {
        const added = Math.max(1, Math.round((Date.now() - prev.startTs) / 60000));
        return { startTs: null, todayMinutes: prev.todayMinutes + added, dateKey: getTodayKey() };
      }
      return { ...prev, startTs: Date.now(), dateKey: getTodayKey() };
    });
  };

  const addDiaperLog = (state: 'dry' | 'wet' | 'dirty') => {
    const timeLabel = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    setDiapers((prev) => [{ id: Date.now().toString(), state, timeLabel, ts: Date.now() }, ...prev].slice(0, 20));
  };

  const completedVaccinesCount = vaccines.filter((v) => v.done).length;
  const vaccinesPercent = Math.round((completedVaccinesCount / vaccines.length) * 100);
  const nextVaccine = vaccines.find((v) => !v.done);

  const activeSleepMinutes = sleep.startTs ? Math.max(0, Math.round((nowTick - sleep.startTs) / 60000)) : 0;
  const totalSleepMinutes = sleep.todayMinutes + activeSleepMinutes;
  const totalSleepHours = Math.floor(totalSleepMinutes / 60);
  const totalSleepRem = totalSleepMinutes % 60;

  const lastFeed = feedLogs[0];
  const lastDiaper = diapers[0];

  const todayTip = useMemo(() => {
    const day = new Date().getDate();
    return DAILY_BABY_TIPS[day % DAILY_BABY_TIPS.length];
  }, []);

  return (
    <section
      id="mammies-app"
      className="py-5 sm:py-7 px-3 sm:px-6 lg:px-8 max-w-2xl lg:max-w-4xl mx-auto space-y-4"
    >
      {/* Mockup 4 Screen 2 Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-2xl bg-[#EEF2FB] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-300 flex items-center justify-center shrink-0">
            <Baby className="w-5 h-5" strokeWidth={2.15} />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-black text-[#181B22] dark:text-white tracking-tight truncate">
              يوميات الرضيع
            </h1>
            <p className="text-xs text-[#647082] dark:text-neutral-400 flex items-center gap-1.5">
              {user ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                  <span>محفوظ سحابياً في حسابكِ</span>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="text-[#F26E1B] font-bold hover:underline cursor-pointer"
                >
                  سجّلي لحفظ السجلات سحابياً
                </button>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleSleepTimer}
            aria-label="مؤقت النوم"
            className={`min-w-[44px] min-h-[44px] rounded-2xl border flex items-center justify-center transition cursor-pointer ${
              sleep.startTs
                ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                : 'bg-white dark:bg-[#17191E] border-[#E8ECF2] dark:border-white/10 text-[#525B6B] dark:text-neutral-300 hover:border-[#6D28D9]/45'
            }`}
          >
            <Clock className="w-5 h-5" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={() => setExpandedCard('feed')}
            aria-label="إضافة رضعة"
            className="min-w-[44px] min-h-[44px] rounded-2xl orange-luxury-accent text-white flex items-center justify-center transition hover:opacity-95 cursor-pointer"
          >
            <Plus className="w-5 h-5" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Baby Selector Card (Matches Mockup 4 Screen 2) */}
      <div className="mammies-soft-card mammies-frame-orange rounded-3xl p-4 sm:p-5 space-y-3">
        <button
          type="button"
          onClick={() => setEditingBaby((v) => !v)}
          className="w-full flex items-center justify-between gap-3 text-start cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-13 h-13 rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/15 border border-[#F8DEC7] dark:border-orange-500/25 text-[#F26E1B] flex items-center justify-center shrink-0">
              <Baby className="w-7 h-7" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <div className="text-base sm:text-lg font-black text-[#181B22] dark:text-white truncate">
                الرضيع: {babyName}
              </div>
              <div className="text-xs font-semibold text-[#647082] dark:text-neutral-400 tabular-nums">
                ({babyAgeMonths} شهور · {babyWeight} كجم)
              </div>
            </div>
          </div>
          {editingBaby ? (
            <ChevronDown className="w-5 h-5 text-[#9AA3B2] shrink-0" />
          ) : (
            <ChevronLeft className="w-5 h-5 text-[#9AA3B2] shrink-0" />
          )}
        </button>

        {editingBaby && (
          <form onSubmit={handleSaveBabyProfile} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-3 border-t border-[#ECEEF3] dark:border-white/10">
            <input
              type="text"
              value={babyName}
              onChange={(e) => setBabyName(e.target.value)}
              placeholder="اسم الرضيع"
              className="min-h-[44px] px-3.5 rounded-xl bg-[#F8F9FB] dark:bg-[#0F1115] border border-[#E8ECF2] dark:border-white/10 text-xs font-bold"
            />
            <input
              type="number"
              min={0}
              max={240}
              value={babyAgeMonths}
              onChange={(e) => setBabyAgeMonths(Number(e.target.value))}
              placeholder="العمر بالشهور"
              className="min-h-[44px] px-3.5 rounded-xl bg-[#F8F9FB] dark:bg-[#0F1115] border border-[#E8ECF2] dark:border-white/10 text-xs font-bold"
            />
            <input
              type="text"
              value={babyWeight}
              onChange={(e) => setBabyWeight(e.target.value)}
              placeholder="الوزن (كجم)"
              className="min-h-[44px] px-3.5 rounded-xl bg-[#F8F9FB] dark:bg-[#0F1115] border border-[#E8ECF2] dark:border-white/10 text-xs font-bold"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl orange-luxury-accent text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>حفظ</span>
            </button>
          </form>
        )}
      </div>

      {/* 4 Main Mockup Cards: الرضاعة · النوم · الحفاظات · التطعيمات والصحة */}
      <div className="space-y-3">
        {/* 1. Feeding Card */}
        <div className="mammies-soft-card mammies-frame-orange rounded-3xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/15 text-[#E06D10] dark:text-orange-300 flex items-center justify-center shrink-0">
                <Utensils className="w-5 h-5" strokeWidth={2.05} />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-black text-[#181B22] dark:text-white">الرضاعة</h2>
                <p className="text-xs font-semibold text-[#647082] dark:text-neutral-400 truncate">
                  {lastFeed
                    ? `آخر رضعة: ${lastFeed.amount} · ${lastFeed.time}`
                    : 'لم تُسجّل رضعة اليوم بعد'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={expandedCard === 'feed'}
              aria-label="عرض سجل الرضاعة"
              onClick={() => setExpandedCard(expandedCard === 'feed' ? null : 'feed')}
              className={`w-12 h-7 rounded-full p-1 transition-colors duration-150 cursor-pointer shrink-0 flex items-center ${
                expandedCard === 'feed'
                  ? 'bg-[#F26E1B] justify-end'
                  : 'bg-[#D5DCE6] dark:bg-white/20 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (expandedCard !== 'feed') setExpandedCard('feed');
              else void addFeed('breast');
            }}
            className="w-full min-h-[44px] rounded-2xl bg-[#F8F9FB] dark:bg-white/5 border border-[#E8ECF2] dark:border-white/10 hover:border-[#F26E1B]/50 text-[#181B22] dark:text-white text-xs sm:text-sm font-black transition cursor-pointer"
          >
            {expandedCard === 'feed' ? 'تسجيل رضعة طبيعية الآن' : 'تسجيل رضعة'}
          </button>

          {expandedCard === 'feed' && (
            <div className="pt-2 border-t border-[#ECEEF3] dark:border-white/10 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'breast' as const, label: 'طبيعية', icon: Heart },
                  { id: 'bottle' as const, label: 'صناعي', icon: Baby },
                  { id: 'solid' as const, label: 'وجبة صلبة', icon: Utensils },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setNewFeedType(f.id)}
                      className={`min-h-[40px] px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                        newFeedType === f.id
                          ? 'orange-luxury-accent text-white border-transparent'
                          : 'bg-white dark:bg-[#0F1115] text-[#525B6B] dark:text-neutral-300 border-[#E8ECF2] dark:border-white/10'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{f.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newFeedAmount}
                  onChange={(e) => setNewFeedAmount(e.target.value)}
                  placeholder="الكمية (مثال: 120 مل أو شوفان)"
                  className="min-h-[42px] bg-[#F8F9FB] dark:bg-[#0F1115] border border-[#E8ECF2] dark:border-white/10 rounded-xl px-3 text-xs"
                />
                <input
                  type="text"
                  value={newFeedNotes}
                  onChange={(e) => setNewFeedNotes(e.target.value)}
                  placeholder="ملاحظة سريعة"
                  className="min-h-[42px] bg-[#F8F9FB] dark:bg-[#0F1115] border border-[#E8ECF2] dark:border-white/10 rounded-xl px-3 text-xs"
                />
              </div>

              <button
                type="button"
                onClick={() => void addFeed()}
                className="w-full min-h-[42px] rounded-xl orange-luxury-accent text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة للسجل</span>
              </button>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {feedLogs.length === 0 ? (
                  <p className="text-xs text-[#647082] text-center py-3">لا توجد رضعات مسجلة بعد.</p>
                ) : (
                  feedLogs.slice(0, 6).map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-2xl bg-[#F8F9FB] dark:bg-white/5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-[#181B22] dark:text-white truncate">{log.amount}</div>
                        {log.notes && <div className="text-[11px] text-[#647082] truncate">{log.notes}</div>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-[#8A94A6] font-mono tabular-nums">{log.time}</span>
                        <button
                          type="button"
                          onClick={() => void deleteFeed(log.id)}
                          aria-label="حذف"
                          className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#9AA3B2] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* 2. Sleep Card */}
        <div className="mammies-soft-card mammies-frame-violet rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[#F4F0FC] dark:bg-violet-500/15 text-[#6D28D9] dark:text-violet-300 flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5" strokeWidth={2.05} />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-black text-[#181B22] dark:text-white">النوم</h2>
              <p className="text-xs font-semibold text-[#647082] dark:text-neutral-400 tabular-nums">
                {sleep.startTs
                  ? `نائم حالياً منذ ${activeSleepMinutes} د · إجمالي اليوم: ${totalSleepHours} س ${totalSleepRem} د`
                  : totalSleepMinutes > 0
                  ? `إجمالي اليوم: ${totalSleepHours} س ${totalSleepRem} د`
                  : 'اضغطي المفتاح لبدء حساب وقت النوم'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={Boolean(sleep.startTs)}
            aria-label="تشغيل أو إيقاف مؤقت النوم"
            onClick={toggleSleepTimer}
            className={`w-12 h-7 rounded-full p-1 transition-colors duration-150 cursor-pointer shrink-0 flex items-center ${
              sleep.startTs
                ? 'bg-[#6D28D9] justify-end'
                : 'bg-[#D5DCE6] dark:bg-white/20 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
          </button>
        </div>

        {/* 3. Diapers Card */}
        <div className="mammies-soft-card mammies-frame-teal rounded-3xl p-4 sm:p-5 space-y-3">
          <button
            type="button"
            onClick={() => setExpandedCard(expandedCard === 'diaper' ? null : 'diaper')}
            className="w-full flex items-center justify-between gap-3 text-start cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-2xl bg-[#EEF6FB] dark:bg-sky-500/15 text-[#0369A1] dark:text-sky-300 flex items-center justify-center shrink-0">
                <Droplets className="w-5 h-5" strokeWidth={2.05} />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-black text-[#181B22] dark:text-white">الحفاظات</h2>
                <p className="text-xs font-semibold text-[#647082] dark:text-neutral-400">
                  {lastDiaper
                    ? `آخر تغيير: ${
                        lastDiaper.state === 'dry' ? 'جاف' : lastDiaper.state === 'wet' ? 'مبلل' : 'متسخ'
                      } · ${formatAgoArabic(Math.max(0, Math.round((Date.now() - lastDiaper.ts) / 60000)))}`
                    : 'سجّلي آخر تغيير بضغطة واحدة'}
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-[#9AA3B2] shrink-0 transition-transform ${
                expandedCard === 'diaper' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {expandedCard === 'diaper' && (
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ECEEF3] dark:border-white/10">
              {[
                { id: 'dry' as const, label: 'جاف' },
                { id: 'wet' as const, label: 'مبلل' },
                { id: 'dirty' as const, label: 'يحتاج تنظيف' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => addDiaperLog(st.id)}
                  className="min-h-[42px] px-2 rounded-xl bg-[#EEF6FB] dark:bg-sky-500/15 hover:bg-[#DCEEFB] text-[#0369A1] dark:text-sky-200 text-xs font-black transition cursor-pointer"
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 4. Vaccines & Health Progress Card (Matches Mockup 4 Screen 2) */}
        <div className="mammies-soft-card mammies-frame-rose rounded-3xl p-4 sm:p-5 space-y-3">
          <button
            type="button"
            onClick={() => setExpandedCard(expandedCard === 'vaccines' ? null : 'vaccines')}
            className="w-full text-start space-y-3 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-11 h-11 rounded-2xl bg-[#EBF7F5] dark:bg-teal-500/15 text-[#0F766E] dark:text-teal-300 flex items-center justify-center shrink-0">
                  <Syringe className="w-5 h-5" strokeWidth={2.05} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-black text-[#181B22] dark:text-white">التطعيمات والصحة</h2>
                  <p className="text-xs font-semibold text-[#647082] dark:text-neutral-400 truncate">
                    {nextVaccine
                      ? `التطعيم القادم: ${nextVaccine.age}`
                      : 'تم إنجاز جميع التطعيمات المجدولة'}
                  </p>
                </div>
              </div>
              <span className="text-sm font-black text-[#0F766E] dark:text-teal-300 font-mono tabular-nums shrink-0">
                {vaccinesPercent}%
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-[#ECEEF3] dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
                style={{ width: `${vaccinesPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-bold text-[#0F766E] dark:text-teal-400">
              <span>تم إنجاز {completedVaccinesCount} من أصل {vaccines.length} تطعيمات</span>
              <span>{expandedCard === 'vaccines' ? 'إخفاء الجدول' : 'عرض الجدول'}</span>
            </div>
          </button>

          {expandedCard === 'vaccines' && (
            <div className="space-y-2 pt-2 border-t border-[#ECEEF3] dark:border-white/10">
              {vaccines.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => void toggleVaccine(v.id)}
                  className={`w-full p-3.5 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-3 text-start ${
                    v.done
                      ? 'bg-[#EBF7F5]/60 dark:bg-teal-950/20 border-teal-200/70 dark:border-teal-800/40'
                      : 'bg-[#F8F9FB] dark:bg-white/5 border-[#E8ECF2] dark:border-white/10 hover:border-[#F26E1B]/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 ${
                        v.done
                          ? 'bg-[#0F766E] border-[#0F766E] text-white'
                          : 'border-[#CBD2DF] dark:border-white/25 bg-white dark:bg-[#0F1115]'
                      }`}
                    >
                      {v.done && <CheckCircle2 className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#181B22] dark:text-white leading-snug">{v.name}</div>
                      <span className="text-[11px] font-bold text-[#F26E1B]">العمر: {v.age}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Extra Tools Switcher (Pregnancy / Food Guide / Tips — Keeps 100% of existing features!) */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { id: 'pregnancy' as const, label: 'حاسبة الحمل', icon: Heart },
          { id: 'food' as const, label: 'دليل التغذية', icon: Utensils },
          { id: 'tips' as const, label: 'إرشادات الرضيع', icon: BookOpen },
        ].map((item) => {
          const Icon = item.icon;
          const active = secondaryView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSecondaryView(active ? 'none' : item.id)}
              className={`min-h-[44px] px-2 rounded-2xl border text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                active
                  ? 'orange-luxury-accent border-transparent text-white'
                  : 'bg-white dark:bg-[#17191E] border-[#E8ECF2] dark:border-white/10 text-[#525B6B] dark:text-neutral-300 hover:border-[#F26E1B]/45'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {secondaryView === 'pregnancy' && (
        <div className="mammies-soft-card rounded-3xl p-5 space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm font-black text-[#181B22] dark:text-white">
              حاسبة الحمل وموعد الولادة المتوقع
            </h3>
            <label className="text-xs text-[#647082] block">تاريخ أول يوم لآخر دورة شهرية:</label>
            <input
              type="date"
              value={lastPeriodDate}
              onChange={(e) => void handleLastPeriodChange(e.target.value)}
              className="w-full min-h-[44px] bg-[#F8F9FB] dark:bg-[#0F1115] border border-[#E8ECF2] dark:border-white/10 rounded-xl px-3.5 text-xs font-bold"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/10 space-y-1">
              <div className="text-xs text-[#647082]">أسبوع الحمل الحالي</div>
              <div className="text-2xl font-black text-[#F26E1B] tabular-nums">الأسبوع {dueInfo.week}</div>
              <div className="text-[11px] font-semibold text-[#525B6B] dark:text-neutral-300">{dueInfo.babySize}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#EBF7F5] dark:bg-teal-500/10 space-y-1">
              <div className="text-xs text-[#647082]">موعد الولادة المتوقع</div>
              <div className="text-base font-black text-[#181B22] dark:text-white">{dueInfo.dueDate}</div>
              <div className="text-[11px] font-bold text-[#0F766E]">بصحة وسلامة بإذن الله</div>
            </div>
          </div>
        </div>
      )}

      {secondaryView === 'food' && (
        <div className="mammies-soft-card rounded-3xl p-5 space-y-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/10 space-y-1">
            <div className="font-black text-[#E06D10] text-sm">4 – 6 شهور</div>
            <p className="text-[#525B6B] dark:text-neutral-300 leading-relaxed">
              هريس خضار ناعم (جزر، كوسة، بطاطا حلوة) — صنف واحد كل 3 أيام.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#EBF7F5] dark:bg-teal-500/10 space-y-1">
            <div className="font-black text-[#0F766E] text-sm">6 – 8 شهور</div>
            <p className="text-[#525B6B] dark:text-neutral-300 leading-relaxed">
              الشوفان، الأرز المسلوق، الأفوكادو، الموز، وصفار البيض المسلوق جيداً.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FDF0F2] dark:bg-rose-950/25 text-rose-900 dark:text-rose-200 space-y-1">
            <div className="font-black flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>ممنوع قبل عمر السنة</span>
            </div>
            <p className="text-[11px] leading-relaxed">العسل الأبيض، حليب الأبقار كمشروب رئيسي، الملح، السكر، والمكسرات الكاملة.</p>
          </div>
        </div>
      )}

      {secondaryView === 'tips' && (
        <div className="mammies-soft-card rounded-3xl p-5 space-y-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#F8F9FB] dark:bg-white/5 space-y-1">
            <div className="font-black text-[#181B22] dark:text-white text-sm">مغص وغازات الرضيع ليلاً</div>
            <p className="text-[#525B6B] dark:text-neutral-300 leading-relaxed">
              تمرين العجلة برفق للساقين، تدليك البطن باتجاه عقارب الساعة، والتجشؤ بعد كل رضعة.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F8F9FB] dark:bg-white/5 space-y-1">
            <div className="font-black text-[#181B22] dark:text-white text-sm">تخفيف ألم التسنين</div>
            <p className="text-[#525B6B] dark:text-neutral-300 leading-relaxed">
              عضّاضة مبردة في الثلاجة (وليست مجمدة) ومسح اللثة بشاش قطني مبلل بماء بارد.
            </p>
          </div>
        </div>
      )}

      {/* Daily Tip Warm Peach Card (Matches Mockup 4 Screen 2 Bottom Card) */}
      <div className="rounded-3xl mammies-peach-strip p-4 sm:p-5 flex items-start gap-3">
        <span className="w-10 h-10 rounded-2xl bg-white/80 dark:bg-white/10 text-[#F26E1B] flex items-center justify-center shrink-0">
          <Lightbulb className="w-5 h-5" strokeWidth={2.1} />
        </span>
        <div className="space-y-0.5">
          <div className="text-sm font-black text-[#181B22] dark:text-white">نصيحة اليوم:</div>
          <p className="text-xs sm:text-sm font-semibold text-[#525B6B] dark:text-neutral-200 leading-relaxed">
            {todayTip}
          </p>
        </div>
      </div>

      {!isInstalled && (
        <button
          type="button"
          onClick={onOpenInstallModal}
          className="w-full min-h-[44px] rounded-2xl bg-white dark:bg-[#17191E] border border-[#E8ECF2] dark:border-white/10 hover:border-[#F26E1B]/50 text-[#181B22] dark:text-white text-xs font-black transition cursor-pointer"
        >
          تثبيت تطبيق ماميز للوصول السريع ليوميات الرضيع
        </button>
      )}
    </section>
  );
};
