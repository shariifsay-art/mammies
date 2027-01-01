import React, { useState, useEffect } from 'react';
import {
  Heart,
  Baby,
  Syringe,
  Utensils,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  BookOpen,
  Stethoscope,
  Pencil,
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
  { id: 'v2', age: 'شهرين', name: 'الخماسي (الدفتيريا، التيتانوس، السعال الديكي، كبدي ب، هييموفيلس) + شلل الأطفال', done: true },
  { id: 'v3', age: '4 شهور', name: 'الجرعة الثانية من الخماسي + شلل الأطفال + الروتا', done: true },
  { id: 'v4', age: '6 شهور', name: 'الجرعة الثالثة من الخماسي + شلل الأطفال الفموي', done: true },
  { id: 'v5', age: '9 شهور', name: 'شلل الأطفال + فيتامين أ (الجرعة الأولى)', done: false },
  { id: 'v6', age: '12 شهر (سنة)', name: 'تطعيم الثلاثي الفيروسي MMR (حصبة، نكاف، حصبة ألمانية)', done: false },
  { id: 'v7', age: '18 شهر', name: 'الجرعة المنشطة للخماسي والثلاثي الفيروسي', done: false },
];

export const MammiesAppExperience: React.FC<MammiesAppExperienceProps> = ({
  isInstalled,
  onOpenInstallModal,
  onOpenAIChat,
}) => {
  const { user, userProfile, openAuthModal } = useFirebase();
  const [activeTab, setActiveTab] = useState<'child' | 'vaccines' | 'pregnancy' | 'food' | 'community'>('child');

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

  const [vaccines, setVaccines] = useState<VaccineItem[]>(DEFAULT_VACCINES);
  const [lastPeriodDate, setLastPeriodDate] = useState('2026-03-01');
  const [dueInfo, setDueInfo] = useState<{ week: number; dueDate: string; babySize: string }>({
    week: 24,
    dueDate: '2026-12-06',
    babySize: 'حبة ذرة (حوالي 30 سم و 600 جرام)',
  });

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
        snap.docs.forEach((d) => {
          doneMap.set(d.id, Boolean(d.data().done));
        });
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

  // Persist locally only for guests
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

    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        babyName: (babyName.trim() || 'طفلي').slice(0, 60),
        babyAgeMonths: Math.max(0, Math.min(240, Math.round(Number(babyAgeMonths) || 0))),
        babyWeight: (babyWeight.trim() || '0').slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleLastPeriodChange = async (dateVal: string) => {
    setLastPeriodDate(dateVal);
    calculateDueDate(dateVal);
    if (!user || !dateVal) return;

    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        lastPeriodDate: dateVal.slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const toggleVaccine = async (id: string) => {
    const target = vaccines.find((v) => v.id === id);
    if (!target) return;
    const nextDone = !target.done;

    if (user) {
      const path = `users/${user.uid}/vaccines/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'vaccines', id), {
          userId: user.uid,
          done: nextDone,
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    }

    setVaccines(vaccines.map((v) => (v.id === id ? { ...v, done: nextDone } : v)));
  };

  const addFeed = async () => {
    if (!newFeedAmount && !newFeedNotes) return;
    const amount = (newFeedAmount.trim() || (newFeedType === 'breast' ? 'رضاعة طبيعية' : 'وجبة')).slice(0, 120);
    const timeLabel = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }).slice(0, 40);
    const notes = newFeedNotes.trim().slice(0, 240);

    if (user) {
      const path = `users/${user.uid}/feedLogs`;
      try {
        await addDoc(collection(db, 'users', user.uid, 'feedLogs'), {
          userId: user.uid,
          type: newFeedType,
          amount,
          timeLabel,
          notes,
          createdAt: serverTimestamp(),
        });
        setNewFeedAmount('');
        setNewFeedNotes('');
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    }

    const item: FeedLog = {
      id: Date.now().toString(),
      type: newFeedType,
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
      const path = `users/${user.uid}/feedLogs/${id}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'feedLogs', id));
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    }
    setFeedLogs(feedLogs.filter((f) => f.id !== id));
  };

  const completedVaccinesCount = vaccines.filter((v) => v.done).length;
  const vaccinesPercent = Math.round((completedVaccinesCount / vaccines.length) * 100);

  return (
    <section
      id="mammies-app"
      className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-b border-neutral-200 dark:border-white/10"
    >
      {/* Header */}
      <div className="mb-6 space-y-1.5">
        <div className="text-xs font-black tracking-wide text-[#FF7900]">
          السجل اليومي للأم والرضيع
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-[#111114] dark:text-white [text-wrap:balance]">
          متابعة الرضاعة، التطعيمات، وحاسبة الحمل
        </h2>
        <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5 flex-wrap">
          {user ? (
            <>
              <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>سجلاتكِ محفوظة سحابياً في حسابكِ ومتاحة من أي جهاز.</span>
            </>
          ) : (
            <>
              <span>كل ما تحتاجينه لمتابعة يوم طفلكِ.</span>
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="text-[#FF7900] underline font-black cursor-pointer"
              >
                سجّلي مجاناً لحفظ السجلات سحابياً
              </button>
            </>
          )}
        </p>
      </div>

      {/* Dr. Mariam Smart Guidance Banner */}
      {onOpenAIChat && (
        <div className="mb-6 p-4 sm:p-5 rounded-3xl border border-[#FF7900]/30 bg-white dark:bg-[#18181B] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 text-start">
            <div className="w-12 h-12 rounded-2xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-[#111114] dark:text-white">
                المساعد الذكي د. مريم للأم والطفل
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5">
                معلومات عامة عن الرضاعة والتطعيمات والتغذية — ولا تغني عن زيارة الطبيب.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAIChat}
            className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>اسألي د. مريم</span>
          </button>
        </div>
      )}

      {/* Main Workspace Frame */}
      <div className="mx-auto max-w-5xl">
        <div className="relative mammies-soft-card overflow-hidden flex flex-col rounded-3xl min-h-[520px]">
          {/* Child Summary Header */}
          <div className="p-4 sm:p-5 bg-[#FFF8F2] dark:bg-[#111318] border-b border-[#FDE1C8]/80 dark:border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#FFF3E8] dark:bg-orange-500/15 text-[#FF7900] border border-[#FDE1C8] dark:border-orange-500/30 flex items-center justify-center shrink-0">
                  <Baby className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#111114] dark:text-white flex items-center gap-2">
                    <span>طفلي: {babyName} · {babyAgeMonths} شهور</span>
                    <button
                      type="button"
                      onClick={() => setEditingBaby(!editingBaby)}
                      title="تعديل بيانات الطفل"
                      aria-label="تعديل بيانات الطفل"
                      className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-neutral-200 dark:hover:bg-white/10 text-neutral-500 flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </h3>
                  <div className="text-xs text-neutral-600 dark:text-neutral-300 flex items-center gap-2 mt-0.5 tabular-nums">
                    <span>الوزن: <strong className="text-[#111114] dark:text-white">{babyWeight} كجم</strong></span>
                    <span>·</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">التطعيمات: {vaccinesPercent}%</span>
                  </div>
                </div>
              </div>

              {!isInstalled && (
                <button
                  type="button"
                  onClick={onOpenInstallModal}
                  className="min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>تثبيت ماميز</span>
                </button>
              )}
            </div>

            {editingBaby && (
              <form onSubmit={handleSaveBabyProfile} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
                <input
                  type="text"
                  value={babyName}
                  onChange={(e) => setBabyName(e.target.value)}
                  placeholder="اسم الطفل"
                  className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  max={240}
                  value={babyAgeMonths}
                  onChange={(e) => setBabyAgeMonths(Number(e.target.value))}
                  placeholder="العمر بالشهور"
                  className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 text-xs"
                />
                <input
                  type="text"
                  value={babyWeight}
                  onChange={(e) => setBabyWeight(e.target.value)}
                  placeholder="الوزن (كجم)"
                  className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 text-xs"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>حفظ البيانات</span>
                </button>
              </form>
            )}
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-5 p-1.5 bg-[#F7F8FA] dark:bg-[#111318] border-b border-[#ECEEF2] dark:border-white/10 gap-1 text-[11px] font-bold text-center">
            {[
              { id: 'child', label: 'الرضاعة', icon: Baby },
              { id: 'vaccines', label: 'التطعيمات', icon: Syringe },
              { id: 'pregnancy', label: 'الحمل', icon: Heart },
              { id: 'food', label: 'التغذية', icon: Utensils },
              { id: 'community', label: 'الإرشادات', icon: BookOpen },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`min-h-[48px] py-1.5 rounded-xl flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                    activeTab === tab.id
                      ? 'orange-luxury-accent text-white shadow-xs'
                      : 'text-[#4B5563] dark:text-neutral-300 hover:bg-white dark:hover:bg-white/5 hover:text-[#14181F]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: FEEDING LOG */}
          {activeTab === 'child' && (
            <div className="p-4 sm:p-6 space-y-5 flex-1 overflow-y-auto">
              <div className="p-4 rounded-2xl bg-[#FFF4EB]/75 dark:bg-[#111114] border border-[#FF7900]/25">
                <div className="text-xs font-black text-[#FF7900] mb-1">
                  تطورات طفلك في عمر {babyAgeMonths} شهور
                </div>
                <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  يبدأ الطفل بالجلوس المستقر دون مساعدة، الاستجابة لاسمه بابتسامة، والتقاط الألعاب الصغيرة وتمريرها بين يديه.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-3">
                <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                  تسجيل رضعة أو وجبة جديدة
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'breast', label: 'رضاعة طبيعية', icon: Heart },
                    { id: 'bottle', label: 'حليب صناعي', icon: Baby },
                    { id: 'solid', label: 'وجبة صلبة', icon: Utensils },
                  ].map((f) => {
                    const Icon = f.icon;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setNewFeedType(f.id as typeof newFeedType)}
                        className={`min-h-[42px] px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                          newFeedType === f.id
                            ? 'bg-[#FF7900] text-white border-[#FF7900]'
                            : 'bg-white dark:bg-[#18181B] text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-white/10'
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
                    placeholder="الكمية (مثال: 120 مل أو هريس خضار)"
                    className="min-h-[44px] bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 rounded-xl px-3.5 text-xs text-[#111114] dark:text-white placeholder-neutral-400 focus:outline-none focus:border-[#FF7900]"
                  />
                  <input
                    type="text"
                    value={newFeedNotes}
                    onChange={(e) => setNewFeedNotes(e.target.value)}
                    placeholder="ملاحظات (مثال: الجانب الأيسر)"
                    className="min-h-[44px] bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 rounded-xl px-3.5 text-xs text-[#111114] dark:text-white placeholder-neutral-400 focus:outline-none focus:border-[#FF7900]"
                  />
                </div>

                <button
                  type="button"
                  onClick={addFeed}
                  className="w-full min-h-[44px] rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة للسجل اليومي</span>
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  سجل اليوم:
                </div>
                {feedLogs.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 text-xs text-neutral-500 text-center">
                    لا توجد رضعات مسجلة في حسابكِ بعد. أضيفي أول رضعة أو وجبة بالأعلى!
                  </div>
                ) : (
                  feedLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
                          {log.type === 'breast' ? (
                            <Heart className="w-4 h-4" />
                          ) : log.type === 'bottle' ? (
                            <Baby className="w-4 h-4" />
                          ) : (
                            <Utensils className="w-4 h-4" />
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-[#111114] dark:text-white">{log.amount}</div>
                          {log.notes && <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{log.notes}</div>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                          {log.time}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteFeed(log.id)}
                          aria-label="حذف"
                          className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-neutral-400 hover:text-rose-600 transition cursor-pointer"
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

          {/* TAB 2: VACCINES */}
          {activeTab === 'vaccines' && (
            <div className="p-4 sm:p-6 space-y-4 flex-1 overflow-y-auto">
              <div className="p-4 rounded-2xl bg-[#E8F8F5] dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/50 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-[#14181F] dark:text-white">جدول التطعيمات الإلزامية</h4>
                    <p className="text-xs text-[#4B5563] dark:text-neutral-300 mt-0.5">
                      تم إنجاز {completedVaccinesCount} من أصل {vaccines.length} تطعيمات
                    </p>
                  </div>
                  <div className="text-xl font-black text-[#0D9488] dark:text-emerald-400 font-mono tabular-nums">
                    {vaccinesPercent}%
                  </div>
                </div>
                <div className="w-full h-2.5 rounded-full bg-white/90 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0D9488] transition-all duration-300"
                    style={{ width: `${vaccinesPercent}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                {vaccines.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => toggleVaccine(v.id)}
                    className={`w-full p-3.5 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-3 text-start ${
                      v.done
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-800/50 text-neutral-600 dark:text-neutral-300'
                        : 'bg-[#F5F5F7] dark:bg-[#111114] border-neutral-200 dark:border-white/10 hover:border-[#FF7900] text-[#111114] dark:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center border transition shrink-0 ${
                          v.done
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-neutral-300 dark:border-neutral-600 bg-white dark:bg-[#18181B]'
                        }`}
                      >
                        {v.done && <CheckCircle2 className="w-4 h-4" />}
                      </span>
                      <div>
                        <div className="text-xs font-bold">{v.name}</div>
                        <span className="text-[11px] text-[#FF7900] font-bold">
                          العمر: {v.age}
                        </span>
                      </div>
                    </div>

                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0">
                      {v.done ? 'تم أخذ اللقاح' : 'قيد الانتظار'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PREGNANCY */}
          {activeTab === 'pregnancy' && (
            <div className="p-4 sm:p-6 space-y-5 flex-1 overflow-y-auto">
              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-3">
                <h4 className="text-sm font-black text-[#111114] dark:text-white flex items-center gap-2">
                  <Heart className="w-4 h-4 text-[#FF7900]" />
                  <span>حاسبة الحمل وموعد الولادة المتوقع (EDD)</span>
                </h4>
                <div className="space-y-1.5">
                  <label className="text-xs text-neutral-600 dark:text-neutral-400 block">
                     تاريخ أول يوم لآخر دورة شهرية (LMP):
                  </label>
                  <input
                    type="date"
                    value={lastPeriodDate}
                    onChange={(e) => handleLastPeriodChange(e.target.value)}
                    className="w-full min-h-[44px] bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 rounded-xl px-3.5 text-xs text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">أسبوع الحمل الحالي:</div>
                  <div className="text-2xl font-black text-[#FF7900] tabular-nums">
                    الأسبوع {dueInfo.week}
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-300">
                    {dueInfo.week <= 13 ? 'الثلث الأول من الحمل' : dueInfo.week <= 27 ? 'الثلث الثاني من الحمل' : 'الثلث الثالث الأخير'}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">موعد الولادة المتوقع:</div>
                  <div className="text-lg font-black text-[#111114] dark:text-white">{dueInfo.dueDate}</div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold">بصحة وسلامة إن شاء الله</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
                <div className="text-xs font-black text-[#111114] dark:text-white">حجم الجنين التقديري هذا الأسبوع:</div>
                <div className="text-sm font-black text-[#FF7900]">{dueInfo.babySize}</div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  نصيحة الأسبوع: احرصي على شرب الماء يومياً، والمشي الخفيف، وتناول الأطعمة الغنية بالحديد والكالسيوم بعد استشارة طبيبك.
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: BABY FOOD GUIDE */}
          {activeTab === 'food' && (
            <div className="p-4 sm:p-6 space-y-3 flex-1 overflow-y-auto text-xs">
              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1">
                <div className="font-black text-[#FF7900] text-sm">من عمر 4 إلى 6 شهور (البداية)</div>
                <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  هريس خضار مسلوق بقوام ناعم: جزر، كوسة، قرع عسلي، بطاطا حلوة. يُجرب صنف واحد لمدة 3 أيام للتأكد من عدم وجود حساسية.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1">
                <div className="font-bold text-teal-700 dark:text-teal-400 text-sm">من عمر 6 إلى 8 شهور</div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  الشوفان، الأرز المسلوق، الأفوكادو، الموز، التفاح المسلوق، وصفار البيض المسلوق جيداً تدريجياً.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1">
                <div className="font-bold text-amber-700 dark:text-amber-400 text-sm">من عمر 8 إلى 12 شهر</div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  الدجاج واللحم المفروم المهروس، الزبادي غير المحلى، العدس الأصفر، والأطعمة القابلة للمسك بالأصابع.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800/50 text-rose-900 dark:text-rose-200 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <span>أطعمة ممنوعة قبل إتمام عمر سنة:</span>
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] pr-2">
                  <li>عسل النحل الطبيعي وحليب الأبقار كمشروب رئيسي.</li>
                  <li>الملح والسكر المضاف لأي وجبة.</li>
                  <li>المكسرات الكاملة والعنب غير المقطع.</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 5: COMMUNITY TIPS */}
          {activeTab === 'community' && (
            <div className="p-5 sm:p-6 space-y-3 flex-1 overflow-y-auto text-xs">
              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1">
                <div className="font-bold text-stone-900 dark:text-stone-100 text-sm">كيف أتعامل مع مغص وغازات الرضيع ليلاً؟</div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  تمرين العجلة برفق لساقي الطفل، تدليك البطن باتجاه عقارب الساعة، والتأكد من تجشؤ الطفل جيداً بعد كل رضعة.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1">
                <div className="font-bold text-stone-900 dark:text-stone-100 text-sm">أعراض التسنين وكيفية تخفيف الألم</div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  استخدمي عاضة مبردة في الثلاجة (ليست في الفريزر) ومسح اللثة بشاش قطني مبلل بماء بارد.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1">
                <div className="font-bold text-stone-900 dark:text-stone-100 text-sm">زيادة إدرار الحليب للأم المرضعة</div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  كثرة الرضاعة بالطلب، شرب 3 لتر سوائل يومياً، تناول الشوفان والتمر، وأخذ قسط كافٍ من الراحة.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
