import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Star,
  Search,
  Headphones,
  Award,
  ChevronRight,
  ChevronLeft,
  Repeat,
} from 'lucide-react';
import confetti from 'canvas-confetti';

import {
  SurahItem,
  buildAudioUrl,
  formatAudioTime,
  calculateProgress,
  filterSurahs,
  stripBismillahPrefix,
} from '../utils/quranHelpers';
import { Language, Theme } from '../utils/translations';

interface KidsQuranSectionProps {
  language?: Language;
  theme?: Theme;
}

interface ReciterOption {
  id: string;
  name: string;
  serverUrl: string;
  description: string;
}

const RECITERS: ReciterOption[] = [
  {
    id: 'minshawi_muallim',
    name: 'الشيخ محمد صديق المنشاوي (مع ترديد الأطفال)',
    serverUrl: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r3/',
    description: 'تسجيل الإذاعة المصرية التاريخي الخالد مع ترديد كورس الأطفال',
  },
  {
    id: 'azazi_muallim',
    name: 'الشيخ الحسيني العزازي (المصحف المعلم للأطفال)',
    serverUrl: 'https://cdn.mp3quran.net/audio/husayni-azazi/r1/',
    description: 'تلاوة تعليمية هادئة مخصصة لرياض الأطفال والمدارس',
  },
  {
    id: 'hussary_murattal',
    name: 'الشيخ محمود خليل الحصري (مرتل حفص)',
    serverUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/',
    description: 'أدق وأوضح مخارج حروف وقواعد التجويد',
  },
];

const SURAHS: SurahItem[] = [
  { number: 1, name: 'سُورَةُ الفَاتِحَةِ', englishName: 'Al-Faatiha', numberOfAyahs: 7, juz: 'fatihah', type: 'مكية' },
  { number: 67, name: 'سُورَةُ المُلْكِ', englishName: 'Al-Mulk', numberOfAyahs: 30, juz: 'tabarak', type: 'مكية' },
  { number: 68, name: 'سُورَةُ القَلَمِ', englishName: 'Al-Qalam', numberOfAyahs: 52, juz: 'tabarak', type: 'مكية' },
  { number: 69, name: 'سُورَةُ الحَاقَّةِ', englishName: 'Al-Haaqqa', numberOfAyahs: 52, juz: 'tabarak', type: 'مكية' },
  { number: 70, name: 'سُورَةُ المَعَارِجِ', englishName: 'Al-Ma\'aarij', numberOfAyahs: 44, juz: 'tabarak', type: 'مكية' },
  { number: 71, name: 'سُورَةُ نُوحٍ', englishName: 'Nooh', numberOfAyahs: 28, juz: 'tabarak', type: 'مكية' },
  { number: 72, name: 'سُورَةُ الجِنِّ', englishName: 'Al-Jinn', numberOfAyahs: 28, juz: 'tabarak', type: 'مكية' },
  { number: 73, name: 'سُورَةُ المُزَّمِّلِ', englishName: 'Al-Muzzammil', numberOfAyahs: 20, juz: 'tabarak', type: 'مكية' },
  { number: 74, name: 'سُورَةُ المُدَّثِّرِ', englishName: 'Al-Muddaththir', numberOfAyahs: 56, juz: 'tabarak', type: 'مكية' },
  { number: 75, name: 'سُورَةُ القِيَامَةِ', englishName: 'Al-Qiyaama', numberOfAyahs: 40, juz: 'tabarak', type: 'مكية' },
  { number: 76, name: 'سُورَةُ الإِنْسَانِ', englishName: 'Al-Insaan', numberOfAyahs: 31, juz: 'tabarak', type: 'مدنية' },
  { number: 77, name: 'سُورَةُ المُرْسَلَاتِ', englishName: 'Al-Mursalaat', numberOfAyahs: 50, juz: 'tabarak', type: 'مكية' },
  { number: 78, name: 'سُورَةُ النَّبَإِ', englishName: 'An-Naba', numberOfAyahs: 40, juz: 'amma', type: 'مكية' },
  { number: 79, name: 'سُورَةُ النَّازِعَاتِ', englishName: 'An-Naazi\'aat', numberOfAyahs: 46, juz: 'amma', type: 'مكية' },
  { number: 80, name: 'سُورَةُ عَبَسَ', englishName: '\'Abasa', numberOfAyahs: 42, juz: 'amma', type: 'مكية' },
  { number: 81, name: 'سُورَةُ التَّكْوِيرِ', englishName: 'At-Takweer', numberOfAyahs: 29, juz: 'amma', type: 'مكية' },
  { number: 82, name: 'سُورَةُ الانفِطَارِ', englishName: 'Al-Infitaar', numberOfAyahs: 19, juz: 'amma', type: 'مكية' },
  { number: 83, name: 'سُورَةُ المُطَفِّفِينَ', englishName: 'Al-Mutaffifeen', numberOfAyahs: 36, juz: 'amma', type: 'مكية' },
  { number: 84, name: 'سُورَةُ الانشِقَاقِ', englishName: 'Al-Inshiqaaq', numberOfAyahs: 25, juz: 'amma', type: 'مكية' },
  { number: 85, name: 'سُورَةُ البُرُوجِ', englishName: 'Al-Burooj', numberOfAyahs: 22, juz: 'amma', type: 'مكية' },
  { number: 86, name: 'سُورَةُ الطَّارِقِ', englishName: 'At-Taariq', numberOfAyahs: 17, juz: 'amma', type: 'مكية' },
  { number: 87, name: 'سُورَةُ الأَعْلَى', englishName: 'Al-A\'laa', numberOfAyahs: 19, juz: 'amma', type: 'مكية' },
  { number: 88, name: 'سُورَةُ الغَاشِيَةِ', englishName: 'Al-Ghaashiya', numberOfAyahs: 26, juz: 'amma', type: 'مكية' },
  { number: 89, name: 'سُورَةُ الفَجْرِ', englishName: 'Al-Fajr', numberOfAyahs: 30, juz: 'amma', type: 'مكية' },
  { number: 90, name: 'سُورَةُ البَلَدِ', englishName: 'Al-Balad', numberOfAyahs: 20, juz: 'amma', type: 'مكية' },
  { number: 91, name: 'سُورَةُ الشَّمْسِ', englishName: 'Ash-Shams', numberOfAyahs: 15, juz: 'amma', type: 'مكية' },
  { number: 92, name: 'سُورَةُ اللَّيْلِ', englishName: 'Al-Layl', numberOfAyahs: 21, juz: 'amma', type: 'مكية' },
  { number: 93, name: 'سُورَةُ الضُّحَى', englishName: 'Ad-Dhuhaa', numberOfAyahs: 11, juz: 'amma', type: 'مكية' },
  { number: 94, name: 'سُورَةُ الشَّرْحِ', englishName: 'Ash-Sharh', numberOfAyahs: 8, juz: 'amma', type: 'مكية' },
  { number: 95, name: 'سُورَةُ التِّينِ', englishName: 'At-Teen', numberOfAyahs: 8, juz: 'amma', type: 'مكية' },
  { number: 96, name: 'سُورَةُ العَلَقِ', englishName: 'Al-\'Alaq', numberOfAyahs: 19, juz: 'amma', type: 'مكية' },
  { number: 97, name: 'سُورَةُ القَدْرِ', englishName: 'Al-Qadr', numberOfAyahs: 5, juz: 'amma', type: 'مكية' },
  { number: 98, name: 'سُورَةُ البَيِّنَةِ', englishName: 'Al-Bayyina', numberOfAyahs: 8, juz: 'amma', type: 'مدنية' },
  { number: 99, name: 'سُورَةُ الزَّلْزَلَةِ', englishName: 'Az-Zalzala', numberOfAyahs: 8, juz: 'amma', type: 'مدنية' },
  { number: 100, name: 'سُورَةُ العَادِيَاتِ', englishName: 'Al-\'Aadiyaat', numberOfAyahs: 11, juz: 'amma', type: 'مكية' },
  { number: 101, name: 'سُورَةُ القَارِعَةِ', englishName: 'Al-Qaari\'a', numberOfAyahs: 11, juz: 'amma', type: 'مكية' },
  { number: 102, name: 'سُورَةُ التَّكَاثُرِ', englishName: 'At-Takaathur', numberOfAyahs: 8, juz: 'amma', type: 'مكية' },
  { number: 103, name: 'سُورَةُ العَصْرِ', englishName: 'Al-\'Asr', numberOfAyahs: 3, juz: 'amma', type: 'مكية' },
  { number: 104, name: 'سُورَةُ الهُمَزَةِ', englishName: 'Al-Humaza', numberOfAyahs: 9, juz: 'amma', type: 'مكية' },
  { number: 105, name: 'سُورَةُ الفِيلِ', englishName: 'Al-Feel', numberOfAyahs: 5, juz: 'amma', type: 'مكية' },
  { number: 106, name: 'سُورَةُ قُرَيْشٍ', englishName: 'Quraish', numberOfAyahs: 4, juz: 'amma', type: 'مكية' },
  { number: 107, name: 'سُورَةُ المَاعُونِ', englishName: 'Al-Maa\'oon', numberOfAyahs: 7, juz: 'amma', type: 'مكية' },
  { number: 108, name: 'سُورَةُ الكَوْثَرِ', englishName: 'Al-Kawthar', numberOfAyahs: 3, juz: 'amma', type: 'مكية' },
  { number: 109, name: 'سُورَةُ الكَافِرُونَ', englishName: 'Al-Kaafiroon', numberOfAyahs: 6, juz: 'amma', type: 'مكية' },
  { number: 110, name: 'سُورَةُ النَّصْرِ', englishName: 'An-Nasr', numberOfAyahs: 3, juz: 'amma', type: 'مدنية' },
  { number: 111, name: 'سُورَةُ المَسَدِ', englishName: 'Al-Masad', numberOfAyahs: 5, juz: 'amma', type: 'مكية' },
  { number: 112, name: 'سُورَةُ الإِخْلَاصِ', englishName: 'Al-Ikhlaas', numberOfAyahs: 4, juz: 'amma', type: 'مكية' },
  { number: 113, name: 'سُورَةُ الفَلَقِ', englishName: 'Al-Falaq', numberOfAyahs: 5, juz: 'amma', type: 'مكية' },
  { number: 114, name: 'سُورَةُ النَّاسِ', englishName: 'An-Naas', numberOfAyahs: 6, juz: 'amma', type: 'مكية' },
];

export const KidsQuranSection: React.FC<KidsQuranSectionProps> = () => {
  const [selectedJuz, setSelectedJuz] = useState<'all' | 'amma' | 'tabarak'>('amma');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReciter, setSelectedReciter] = useState<string>('minshawi_muallim');
  const [currentSurah, setCurrentSurah] = useState<SurahItem>(SURAHS[SURAHS.length - 1]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);

  const [memorizedSurahs, setMemorizedSurahs] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('mammies_quran_memorized');
      return saved ? JSON.parse(saved) : [1, 112, 113, 114];
    } catch {
      return [1, 112, 113, 114];
    }
  });

  const [ayahsText, setAyahsText] = useState<string[]>([]);
  const [isLoadingText, setIsLoadingText] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeReciter = RECITERS.find((r) => r.id === selectedReciter) || RECITERS[0];

  useEffect(() => {
    let isCancelled = false;
    setIsLoadingText(true);

    fetch(`https://api.alquran.cloud/v1/surah/${currentSurah.number}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isCancelled && data.code === 200 && data.data?.ayahs) {
          const texts = data.data.ayahs.map((a: { text: string }) => a.text);
          setAyahsText(texts);
        }
      })
      .catch((err) => {
        console.warn('Could not load text for surah:', err);
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingText(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [currentSurah]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = buildAudioUrl(activeReciter.serverUrl, currentSurah.number);
      audioRef.current.load();
      if (isPlaying) {
        setIsLoadingAudio(true);
        audioRef.current.play().catch(() => setIsPlaying(false));
      }
    }
  }, [currentSurah, selectedReciter]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setIsLoadingAudio(true);
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false))
        .finally(() => setIsLoadingAudio(false));
    }
  };

  const handleAudioTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleAudioEnded = () => {
    if (isRepeat && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    } else {
      const currentIndex = SURAHS.findIndex((s) => s.number === currentSurah.number);
      if (currentIndex < SURAHS.length - 1) {
        setCurrentSurah(SURAHS[currentIndex + 1]);
      } else {
        setIsPlaying(false);
      }
    }
  };

  const toggleMemorized = (surahNum: number) => {
    setMemorizedSurahs((prev) => {
      let updated: number[];
      if (prev.includes(surahNum)) {
        updated = prev.filter((n) => n !== surahNum);
      } else {
        updated = [...prev, surahNum];
        confetti({
          particleCount: 60,
          spread: 55,
          origin: { y: 0.7 },
        });
      }
      try {
        localStorage.setItem('mammies_quran_memorized', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const filteredSurahs = filterSurahs(SURAHS, selectedJuz, searchQuery);

  const ammaTotal = SURAHS.filter((s) => s.juz === 'amma' || s.number === 1).length;
  const ammaMemorized = memorizedSurahs.filter((n) =>
    SURAHS.some((s) => s.number === n && (s.juz === 'amma' || s.number === 1))
  ).length;
  const progressPercent = calculateProgress(ammaMemorized, ammaTotal);

  return (
    <section
      id="kids-quran-section"
      className="py-14 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-b border-stone-200 dark:border-[#2E2A27] transition-colors"
    >
      <audio
        ref={audioRef}
        onTimeUpdate={handleAudioTimeUpdate}
        onEnded={handleAudioEnded}
        onWaiting={() => setIsLoadingAudio(true)}
        onPlaying={() => setIsLoadingAudio(false)}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration);
        }}
      />

      {/* Editorial Header + Memorization Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-bold tracking-wide text-teal-700 dark:text-teal-400">
            التحفيظ السمعي والنطق الصحيح · جزء عمّ وجزء تبارك
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-stone-900 dark:text-stone-50">
            المصحف المعلم للأطفال والبراعم
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            التلاوة الإذاعية للشيخ محمد صديق المنشاوي والحصري والعزازي مع ترديد الأطفال وتحديد السور المحفوظة.
          </p>
        </div>

        {/* Memorization Progress Widget */}
        <div className="p-4 rounded-2xl border border-teal-200 dark:border-teal-800/50 bg-teal-50/60 dark:bg-teal-950/20 flex items-center gap-4 shrink-0 min-w-[260px]">
          <div className="w-11 h-11 rounded-xl bg-teal-700 dark:bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-stone-900 dark:text-stone-100">
              <span>إنجاز جزء عمّ</span>
              <span className="font-mono tabular-nums text-teal-700 dark:text-teal-400">
                {ammaMemorized}/{ammaTotal} ({progressPercent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-teal-200/70 dark:bg-[#24211F] overflow-hidden">
              <div
                className="h-full bg-teal-700 dark:bg-teal-500 transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Reciter Selector */}
      <div className="mb-6 p-4 rounded-2xl border border-stone-200 dark:border-[#2E2A27] bg-white dark:bg-[#1B1917] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-stone-700 dark:text-stone-200 shrink-0">
          <Headphones className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <span>اختيار المقرئ:</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full md:w-auto">
          {RECITERS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedReciter(r.id)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold transition text-right cursor-pointer border ${
                selectedReciter === r.id
                  ? 'bg-teal-700 dark:bg-teal-600 text-white border-teal-700 dark:border-teal-600'
                  : 'bg-[#FAF8F5] dark:bg-[#12100F] text-stone-700 dark:text-stone-300 border-stone-200 dark:border-[#2E2A27] hover:border-teal-400'
              }`}
            >
              <div className="line-clamp-1">{r.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* MAIN AUDIO PLAYER & QURAN TEXT CARD */}
      <div className="p-6 sm:p-8 rounded-3xl border border-stone-200 dark:border-[#2E2A27] bg-white dark:bg-[#1B1917] mb-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-[#2E2A27] pb-5">
          <div className="space-y-1 text-center sm:text-right">
            <div className="text-xs font-bold text-teal-700 dark:text-teal-400">
              {currentSurah.type} · {currentSurah.numberOfAyahs} آيات
            </div>
            <h3 className="text-3xl font-bold font-arabic text-stone-900 dark:text-stone-50">
              {currentSurah.name}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              بصوت {activeReciter.name}
            </p>
          </div>

          <button
            type="button"
            onClick={() => toggleMemorized(currentSurah.number)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer border ${
              memorizedSurahs.includes(currentSurah.number)
                ? 'bg-teal-700 dark:bg-teal-600 text-white border-teal-700 dark:border-teal-600'
                : 'bg-[#FAF8F5] dark:bg-[#12100F] text-stone-700 dark:text-stone-200 border-stone-200 dark:border-[#2E2A27] hover:border-teal-500'
            }`}
          >
            <Star
              className={`w-4 h-4 ${
                memorizedSurahs.includes(currentSurah.number) ? 'fill-current text-amber-300' : ''
              }`}
            />
            <span>
              {memorizedSurahs.includes(currentSurah.number)
                ? 'تم حفظ السورة'
                : 'تحديد كمحفوظة'}
            </span>
          </button>
        </div>

        {/* Audio Scrubber */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-mono tabular-nums">
            <span>{formatAudioTime(currentTime)}</span>
            <span>{formatAudioTime(duration)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={(e) => {
              if (audioRef.current) {
                audioRef.current.currentTime = Number(e.target.value);
                setCurrentTime(Number(e.target.value));
              }
            }}
            className="w-full h-2 rounded-lg bg-stone-200 dark:bg-[#24211F] appearance-none cursor-pointer accent-teal-700 dark:accent-teal-500"
          />
        </div>

        {/* Player Controls */}
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-3">
          <button
            type="button"
            onClick={() => setIsRepeat(!isRepeat)}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
              isRepeat
                ? 'bg-teal-50 dark:bg-teal-950/30 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700'
                : 'bg-[#FAF8F5] dark:bg-[#12100F] text-stone-600 dark:text-stone-400 border-stone-200 dark:border-[#2E2A27]'
            }`}
          >
            <Repeat className="w-4 h-4" />
            <span>تكرار السورة {isRepeat ? '(مفعل)' : ''}</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const idx = SURAHS.findIndex((s) => s.number === currentSurah.number);
                if (idx > 0) setCurrentSurah(SURAHS[idx - 1]);
              }}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] hover:bg-stone-200 dark:hover:bg-[#24211F] text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-[#2E2A27] flex items-center justify-center transition cursor-pointer"
              title="السورة السابقة"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              className="w-14 h-14 rounded-2xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-sm"
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
            >
              {isLoadingAudio ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current mr-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                const idx = SURAHS.findIndex((s) => s.number === currentSurah.number);
                if (idx < SURAHS.length - 1) setCurrentSurah(SURAHS[idx + 1]);
              }}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] hover:bg-stone-200 dark:hover:bg-[#24211F] text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-[#2E2A27] flex items-center justify-center transition cursor-pointer"
              title="السورة التالية"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (audioRef.current) audioRef.current.currentTime = Math.max(0, currentTime - 5);
            }}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] hover:bg-stone-200 dark:hover:bg-[#24211F] text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-[#2E2A27] text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إرجاع 5 ثوانٍ</span>
          </button>
        </div>

        {/* VERSES TEXT CONTAINER */}
        <div className="p-6 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-center space-y-4 max-h-72 overflow-y-auto">
          {currentSurah.number !== 1 && currentSurah.number !== 9 && (
            <div className="text-teal-800 dark:text-teal-400 font-arabic text-xl border-b border-stone-200 dark:border-[#2E2A27] pb-3">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </div>
          )}

          {isLoadingText ? (
            <div className="py-8 text-xs text-stone-500 dark:text-stone-400">
              جاري تحميل آيات {currentSurah.name}...
            </div>
          ) : ayahsText.length > 0 ? (
            <div className="text-xl sm:text-2xl text-stone-900 dark:text-stone-100 font-arabic leading-[2.2] text-center">
              {ayahsText.map((rawAyah, idx) => {
                const ayah = stripBismillahPrefix(rawAyah, currentSurah.number, idx);
                return (
                  <span key={idx} className="inline">
                    {ayah}{' '}
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-teal-600/40 text-xs text-teal-800 dark:text-teal-300 font-sans tabular-nums mx-1">
                      {idx + 1}
                    </span>{' '}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-stone-500 dark:text-stone-400 py-4">
              استمع للآيات الكريمة مع الترديد وتدريب الطفل على الحفظ.
            </div>
          )}
        </div>
      </div>

      {/* SURAH LIST & JUZ SWITCHER */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex gap-1.5 p-1 rounded-xl bg-[#F3EFE8] dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] text-xs font-bold w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setSelectedJuz('amma')}
              className={`min-h-[38px] flex-1 sm:flex-none px-4 rounded-lg transition cursor-pointer ${
                selectedJuz === 'amma'
                  ? 'bg-teal-700 dark:bg-teal-600 text-white'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              جزء عمّ (37 سورة)
            </button>

            <button
              type="button"
              onClick={() => setSelectedJuz('tabarak')}
              className={`min-h-[38px] flex-1 sm:flex-none px-4 rounded-lg transition cursor-pointer ${
                selectedJuz === 'tabarak'
                  ? 'bg-teal-700 dark:bg-teal-600 text-white'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              جزء تبارك (11 سورة)
            </button>

            <button
              type="button"
              onClick={() => setSelectedJuz('all')}
              className={`min-h-[38px] flex-1 sm:flex-none px-4 rounded-lg transition cursor-pointer ${
                selectedJuz === 'all'
                  ? 'bg-teal-700 dark:bg-teal-600 text-white'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              الكل
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute right-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن اسم السورة..."
              className="w-full min-h-[42px] py-2 pr-10 pl-3 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] text-xs text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:border-teal-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSurahs.map((surah) => {
            const isCurrent = currentSurah.number === surah.number;
            const isMemorized = memorizedSurahs.includes(surah.number);

            return (
              <div
                key={surah.number}
                onClick={() => {
                  setCurrentSurah(surah);
                  setIsPlaying(true);
                }}
                className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 text-right cursor-pointer ${
                  isCurrent
                    ? 'bg-teal-50/70 dark:bg-teal-950/25 border-teal-600 dark:border-teal-500'
                    : 'bg-white dark:bg-[#1B1917] border-stone-200 dark:border-[#2E2A27] hover:border-teal-400'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-mono font-bold tabular-nums shrink-0 ${
                      isCurrent
                        ? 'bg-teal-700 dark:bg-teal-600 text-white'
                        : 'bg-[#FAF8F5] dark:bg-[#12100F] text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-[#2E2A27]'
                    }`}
                  >
                    {surah.number}
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-stone-900 dark:text-stone-100 font-arabic">
                      {surah.name}
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {surah.numberOfAyahs} آيات · {surah.type}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMemorized(surah.number);
                    }}
                    className={`min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center transition cursor-pointer ${
                      isMemorized
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                        : 'text-stone-400 hover:text-amber-600'
                    }`}
                    title={isMemorized ? 'محفوظة بنجاح' : 'وضع علامة تم الحفظ'}
                  >
                    <Star className={`w-4 h-4 ${isMemorized ? 'fill-current' : ''}`} />
                  </button>

                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition ${
                      isCurrent && isPlaying
                        ? 'bg-teal-700 text-white'
                        : 'bg-[#FAF8F5] dark:bg-[#24211F] text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    {isCurrent && isPlaying ? (
                      <Pause className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
