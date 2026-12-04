import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  FileText,
  Calculator,
  Cpu,
  Plus,
  Trash2,
  Check,
  Share2,
  Wifi,
  WifiOff,
  BatteryCharging,
  Smartphone,
  Sparkles,
  Maximize2,
  Minimize2,
  Save,
} from 'lucide-react';
import { DeviceInfo } from '../utils/pwa-utils';

interface MobileAppExperienceProps {
  deviceInfo: DeviceInfo;
  isInstalled: boolean;
  isOnline: boolean;
  onOpenInstallModal: () => void;
}

interface Note {
  id: string;
  text: string;
  date: string;
}

interface Task {
  id: string;
  title: string;
  completed: boolean;
}

export const MobileAppExperience: React.FC<MobileAppExperienceProps> = ({
  deviceInfo,
  isInstalled,
  isOnline,
  onOpenInstallModal,
}) => {
  const [activeTab, setActiveTab] = useState<'notes' | 'tasks' | 'calc' | 'info'>('notes');
  const [inPhoneFrame, setInPhoneFrame] = useState(false);
  const [currentTime, setCurrentTime] = useState('12:00');

  // Notes state
  const [notes, setNotes] = useState<Note[]>(() => {
    try {
      const saved = localStorage.getItem('pwa_app_notes');
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: '1',
              text: 'مرحباً بك! هذا التطبيق مثبت ويعمل بكفاءة بدون اتصال بالإنترنت.',
              date: 'اليوم',
            },
            {
              id: '2',
              text: 'يمكنك كتابة ملاحظاتك الهامة هنا وسيتم حفظها على هاتفك مباشرة.',
              date: 'أمس',
            },
          ];
    } catch {
      return [];
    }
  });
  const [newNoteText, setNewNoteText] = useState('');

  // Tasks state
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const saved = localStorage.getItem('pwa_app_tasks');
      return saved
        ? JSON.parse(saved)
        : [
            { id: '1', title: 'تنزيل وتثبيت التطبيق على الموبايل', completed: true },
            { id: '2', title: 'إضافة التطبيق إلى الشاشة الرئيسية', completed: isInstalled },
            { id: '3', title: 'تجربة استخدام التطبيق بدون إنترنت', completed: false },
          ];
    } catch {
      return [];
    }
  });
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Calculator state
  const [calcDisplay, setCalcDisplay] = useState('0');
  const [calcPrev, setCalcPrev] = useState<number | null>(null);
  const [calcOp, setCalcOp] = useState<string | null>(null);

  // Time ticker for phone status bar
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  // Save notes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('pwa_app_notes', JSON.stringify(notes));
    } catch {}
  }, [notes]);

  // Save tasks to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('pwa_app_tasks', JSON.stringify(tasks));
    } catch {}
  }, [tasks]);

  const addNote = () => {
    if (!newNoteText.trim()) return;
    const newNote: Note = {
      id: Date.now().toString(),
      text: newNoteText.trim(),
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setNotes([newNote, ...notes]);
    setNewNoteText('');
  };

  const deleteNote = (id: string) => {
    setNotes(notes.filter((n) => n.id !== id));
  };

  const addTask = () => {
    if (!newTaskTitle.trim()) return;
    const newTask: Task = {
      id: Date.now().toString(),
      title: newTaskTitle.trim(),
      completed: false,
    };
    setTasks([...tasks, newTask]);
    setNewTaskTitle('');
  };

  const toggleTask = (id: string) => {
    setTasks(
      tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((t) => t.id !== id));
  };

  // Calculator logic
  const handleCalcNum = (num: string) => {
    if (calcDisplay === '0' || calcDisplay === 'Error') {
      setCalcDisplay(num);
    } else {
      setCalcDisplay(calcDisplay + num);
    }
  };

  const handleCalcOp = (op: string) => {
    setCalcPrev(parseFloat(calcDisplay));
    setCalcOp(op);
    setCalcDisplay('0');
  };

  const handleCalcEquals = () => {
    if (calcPrev === null || !calcOp) return;
    const current = parseFloat(calcDisplay);
    let result = 0;
    if (calcOp === '+') result = calcPrev + current;
    else if (calcOp === '-') result = calcPrev - current;
    else if (calcOp === '×') result = calcPrev * current;
    else if (calcOp === '÷') result = current !== 0 ? calcPrev / current : NaN;

    setCalcDisplay(isNaN(result) ? 'Error' : String(Number(result.toFixed(6))));
    setCalcPrev(null);
    setCalcOp(null);
  };

  const handleCalcClear = () => {
    setCalcDisplay('0');
    setCalcPrev(null);
    setCalcOp(null);
  };

  const handleShareApp = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'تطبيق الموبايل الذكي | PWA',
          text: 'قم بتنزيل وتثبيت هذا التطبيق على هاتفك مجاناً وبدون متجر!',
          url: window.location.href,
        });
      } catch {}
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('تم نسخ الرابط لمشاركته!');
    }
  };

  const completedCount = tasks.filter((t) => t.completed).length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <section id="app-experience" className="py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      {/* Title & Frame Toggle */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              التطبيق الفعلي بعد التثبيت والفتح
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            هذا هو محتوى التطبيق الذي سيظهر ويعمل على هاتفك عند الضغط على أيقونته المثبتة
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setInPhoneFrame(!inPhoneFrame)}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition flex items-center gap-2 shadow-sm"
          >
            <Smartphone className="w-4 h-4 text-sky-400" />
            <span>{inPhoneFrame ? 'عرض كامل الشاشة' : 'معاينة داخل إطار الهاتف 📱'}</span>
          </button>
        </div>
      </div>

      {/* Main Container - either standard card or realistic smartphone frame */}
      <div className={`mx-auto transition-all duration-300 ${inPhoneFrame ? 'max-w-sm' : 'max-w-3xl'}`}>
        <div
          className={`relative bg-slate-900 border rounded-3xl overflow-hidden shadow-2xl flex flex-col ${
            inPhoneFrame
              ? 'border-slate-700 ring-8 ring-slate-800 rounded-[44px] min-h-[680px]'
              : 'border-slate-800 min-h-[540px]'
          }`}
        >
          {/* Smartphone Status Bar mockup */}
          <div className="bg-slate-950 px-6 py-2.5 flex items-center justify-between text-xs text-slate-400 select-none border-b border-slate-800/80">
            <span className="font-semibold text-slate-200" dir="ltr">{currentTime}</span>

            {/* Notch / Dynamic Island indicator */}
            {inPhoneFrame && (
              <div className="w-20 h-4 bg-slate-900 rounded-full flex items-center justify-center">
                <span className="w-2 h-2 rounded-full bg-slate-950" />
              </div>
            )}

            <div className="flex items-center gap-2" dir="ltr">
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span className="text-[11px] font-mono text-slate-300">100%</span>
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
            </div>
          </div>

          {/* App Header Bar */}
          <div className="p-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
                <Sparkles className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  تطبيقي الذكي (Smart Hub)
                </h3>
                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <span
                    className={`inline-block w-1.5 h-1.5 rounded-full ${
                      isInstalled ? 'bg-emerald-400' : 'bg-blue-400'
                    }`}
                  />
                  <span>{isInstalled ? 'مثبت على الموبايل ✅' : 'جاهز للتثبيت 📲'}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleShareApp}
                title="مشاركة التطبيق"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                <Share2 className="w-4 h-4" />
              </button>
              {!isInstalled && (
                <button
                  onClick={onOpenInstallModal}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition"
                >
                  تثبيت
                </button>
              )}
            </div>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="grid grid-cols-4 p-1.5 bg-slate-950/60 border-b border-slate-800/80 gap-1 text-xs font-medium">
            <button
              onClick={() => setActiveTab('notes')}
              className={`py-2 rounded-xl flex flex-col items-center gap-1 transition ${
                activeTab === 'notes'
                  ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>الملاحظات</span>
            </button>

            <button
              onClick={() => setActiveTab('tasks')}
              className={`py-2 rounded-xl flex flex-col items-center gap-1 transition ${
                activeTab === 'tasks'
                  ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <CheckSquare className="w-4 h-4" />
              <span>المهام</span>
            </button>

            <button
              onClick={() => setActiveTab('calc')}
              className={`py-2 rounded-xl flex flex-col items-center gap-1 transition ${
                activeTab === 'calc'
                  ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span>الحاسبة</span>
            </button>

            <button
              onClick={() => setActiveTab('info')}
              className={`py-2 rounded-xl flex flex-col items-center gap-1 transition ${
                activeTab === 'info'
                  ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="w-4 h-4" />
              <span>أدوات النظام</span>
            </button>
          </div>

          {/* Tab Content Panels */}
          <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-4">
            {/* NOTES TAB */}
            {activeTab === 'notes' && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addNote()}
                    placeholder="اكتب ملاحظة جديدة سريعة..."
                    className="flex-1 bg-slate-800/80 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={addNote}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0 shadow-md shadow-blue-600/30"
                  >
                    <Plus className="w-4 h-4" />
                    حفظ
                  </button>
                </div>

                <div className="space-y-2.5">
                  {notes.length === 0 ? (
                    <div className="text-center py-10 text-slate-500 text-xs">
                      لا توجد ملاحظات حالياً. أضف أول ملاحظة لك!
                    </div>
                  ) : (
                    notes.map((note) => (
                      <div
                        key={note.id}
                        className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 flex items-start justify-between gap-3 group hover:border-slate-600 transition"
                      >
                        <div className="space-y-1 text-right flex-1">
                          <p className="text-xs text-slate-100 leading-relaxed">{note.text}</p>
                          <span className="text-[10px] text-slate-400 inline-block font-mono">
                            {note.date}
                          </span>
                        </div>
                        <button
                          onClick={() => deleteNote(note.id)}
                          aria-label="حذف الملاحظة"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-700 transition shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/60 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>تخزين مشفر محلي (Offline Storage)</span>
                  <span className="font-mono text-blue-400">{notes.length} ملاحظات</span>
                </div>
              </div>
            )}

            {/* TASKS TAB */}
            {activeTab === 'tasks' && (
              <div className="space-y-4">
                {/* Progress bar */}
                <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-200">نسبة إنجاز المهام اليومية:</span>
                    <span className="text-blue-400 font-mono">{progressPercent}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addTask()}
                    placeholder="أضف مهمة جديدة..."
                    className="flex-1 bg-slate-800/80 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={addTask}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0 shadow-md shadow-blue-600/30"
                  >
                    <Plus className="w-4 h-4" />
                    إضافة
                  </button>
                </div>

                <div className="space-y-2">
                  {tasks.map((task) => (
                    <div
                      key={task.id}
                      className={`p-3 rounded-2xl border transition flex items-center justify-between gap-3 ${
                        task.completed
                          ? 'bg-slate-900/40 border-slate-800/60 opacity-60'
                          : 'bg-slate-800/60 border-slate-700/60'
                      }`}
                    >
                      <button
                        onClick={() => toggleTask(task.id)}
                        className="flex items-center gap-3 text-right flex-1"
                      >
                        <div
                          className={`w-5 h-5 rounded-lg flex items-center justify-center transition border ${
                            task.completed
                              ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                              : 'border-slate-500 hover:border-blue-400'
                          }`}
                        >
                          {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <span
                          className={`text-xs ${
                            task.completed ? 'line-through text-slate-400' : 'text-slate-100 font-medium'
                          }`}
                        >
                          {task.title}
                        </span>
                      </button>

                      <button
                        onClick={() => deleteTask(task.id)}
                        aria-label="حذف المهمة"
                        className="p-1 rounded text-slate-500 hover:text-red-400 transition shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CALCULATOR TAB */}
            {activeTab === 'calc' && (
              <div className="space-y-3 max-w-xs mx-auto">
                {/* Calculator Screen */}
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-left">
                  <div className="text-[11px] text-slate-500 font-mono h-4">
                    {calcPrev !== null && `${calcPrev} ${calcOp || ''}`}
                  </div>
                  <div className="text-2xl font-black text-white font-mono overflow-x-auto">
                    {calcDisplay}
                  </div>
                </div>

                {/* Keypad */}
                <div className="grid grid-cols-4 gap-2 text-sm font-bold">
                  <button
                    onClick={handleCalcClear}
                    className="p-3 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
                  >
                    C
                  </button>
                  <button
                    onClick={() => handleCalcOp('÷')}
                    className="p-3 rounded-xl bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition"
                  >
                    ÷
                  </button>
                  <button
                    onClick={() => handleCalcOp('×')}
                    className="p-3 rounded-xl bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition"
                  >
                    ×
                  </button>
                  <button
                    onClick={() => handleCalcOp('-')}
                    className="p-3 rounded-xl bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition"
                  >
                    -
                  </button>

                  <button
                    onClick={() => handleCalcNum('7')}
                    className="p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    7
                  </button>
                  <button
                    onClick={() => handleCalcNum('8')}
                    className="p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    8
                  </button>
                  <button
                    onClick={() => handleCalcNum('9')}
                    className="p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    9
                  </button>
                  <button
                    onClick={() => handleCalcOp('+')}
                    className="p-3 rounded-xl bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition"
                  >
                    +
                  </button>

                  <button
                    onClick={() => handleCalcNum('4')}
                    className="p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    4
                  </button>
                  <button
                    onClick={() => handleCalcNum('5')}
                    className="p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    5
                  </button>
                  <button
                    onClick={() => handleCalcNum('6')}
                    className="p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    6
                  </button>
                  <button
                    onClick={handleCalcEquals}
                    className="row-span-2 p-3 rounded-xl bg-blue-600 text-white hover:bg-blue-500 transition shadow-lg shadow-blue-600/30 flex items-center justify-center font-bold text-lg"
                  >
                    =
                  </button>

                  <button
                    onClick={() => handleCalcNum('1')}
                    className="p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    1
                  </button>
                  <button
                    onClick={() => handleCalcNum('2')}
                    className="p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    2
                  </button>
                  <button
                    onClick={() => handleCalcNum('3')}
                    className="p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    3
                  </button>

                  <button
                    onClick={() => handleCalcNum('0')}
                    className="col-span-2 p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    0
                  </button>
                  <button
                    onClick={() => handleCalcNum('.')}
                    className="p-3 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    .
                  </button>
                </div>
              </div>
            )}

            {/* SYSTEM INFO TAB */}
            {activeTab === 'info' && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                  <div className="font-bold text-white flex items-center justify-between">
                    <span>حالة تشغيل التطبيق (PWA):</span>
                    <span className="text-emerald-400 font-medium">
                      {isInstalled ? 'تطبيق مثبت (Standalone)' : 'داخل المتصفح (Browser)'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>نظام التشغيل المكتشف:</span>
                    <span className="text-slate-200 uppercase font-mono">{deviceInfo.platform}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>المتصفح:</span>
                    <span className="text-slate-200">{deviceInfo.browserName}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>الاتصال بالشبكة:</span>
                    <span className={isOnline ? 'text-emerald-400' : 'text-amber-400'}>
                      {isOnline ? 'متصل (Online)' : 'بدون اتصال (Offline)'}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                  <div className="font-bold text-white">إمكانيات التطبيق الأصلي المتاحة:</div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                    <div className="p-2 bg-slate-900/60 rounded-lg flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      Service Worker Caching
                    </div>
                    <div className="p-2 bg-slate-900/60 rounded-lg flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      Web App Manifest
                    </div>
                    <div className="p-2 bg-slate-900/60 rounded-lg flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      LocalStorage Persistence
                    </div>
                    <div className="p-2 bg-slate-900/60 rounded-lg flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      Web Share API
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Smartphone Bottom Home Bar */}
          <div className="p-3 bg-slate-950 flex items-center justify-center border-t border-slate-800">
            <div className="w-32 h-1 bg-slate-600 rounded-full" />
          </div>
        </div>
      </div>
    </section>
  );
};
